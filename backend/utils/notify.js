import { Notification } from "../models/Notification.js";
import { io } from "../socket/socket.js";

export const notificationPopulate = [
  { path: "sender", select: "name profilePic" },
  { path: "post", select: "post.url type caption" },
];

// Notification fail ho toh asli like/comment/follow fail nahi hona chahiye, isliye error sirf log hota hai
export const notify = async ({ recipient, sender, type, post }) => {
  if (!recipient || recipient.equals(sender)) return;

  try {
    const notification = await Notification.create({ recipient, sender, type, post });
    await notification.populate(notificationPopulate);
    io.to(recipient.toString()).emit("newNotification", notification);
  } catch (error) {
    console.error("Notification error:", error.message);
  }
};

// Unlike / unfollow pe purani notification hatao, taaki dobara like karne se duplicate na bane
export const removeNotification = async (filter) => {
  try {
    await Notification.deleteMany(filter);
    if (filter.recipient) io.to(filter.recipient.toString()).emit("notificationsChanged");
  } catch (error) {
    console.error("Notification error:", error.message);
  }
};
