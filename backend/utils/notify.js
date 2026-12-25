import { Notification } from "../models/notificationModel.js";
import { logger } from "./logger.js";
import { io } from "../socket/socket.js";

const PREVIEW_LENGTH = 80;

export const populateNotification = (query) =>
  query
    .populate("sender", "name profilePic")
    .populate("post", "type post.url");

// Notification save karke recipient ke open tabs ko turant bhejta hai.
// Fail ho jaye toh sirf log hota hai: like/follow/comment khud fail nahi hona chahiye
export const notify = async ({ recipient, sender, type, post, commentId, chat, text }) => {
  if (!recipient || recipient.toString() === sender.toString()) return;

  try {
    const { _id } = await Notification.create({
      recipient,
      sender,
      type,
      post,
      commentId,
      chat,
      text: text?.slice(0, PREVIEW_LENGTH),
    });

    const notification = await populateNotification(Notification.findById(_id));
    if (notification) io.to(recipient.toString()).emit("notification", notification);
  } catch (error) {
    logger.error({ err: error }, "Notification error");
  }
};

// Unlike, unfollow ya comment delete hone pe purani notification hatao
export const removeNotifications = async (filter) => {
  try {
    const old = await Notification.find(filter).select("recipient");
    if (!old.length) return;

    await Notification.deleteMany({ _id: { $in: old.map((n) => n._id) } });
    old.forEach((n) =>
      io.to(n.recipient.toString()).emit("notificationRemoved", n._id)
    );
  } catch (error) {
    logger.error({ err: error }, "Notification error");
  }
};
