import mongoose from "mongoose";
import { Chat } from "../models/ChatModel.js";
import { Messages } from "../models/Messages.js";
import { User } from "../models/userModel.js";
import { io } from "../socket/socket.js";
import { getMessagePage } from "../utils/messagePage.js";
import { formatChat } from "../utils/formatChat.js";
import { notify, removeNotifications } from "../utils/notify.js";
import TryCatch from "../utils/Trycatch.js";

const MAX_MEMBERS = 50;
const MAX_NAME = 50;

const rooms = (ids) => ids.map((id) => id.toString());

const cleanName = (name) => (typeof name === "string" ? name.trim() : "");

// Group dhundho aur check karo ki user member hai. Na mile toh response bhejkar null deta hai.
// Non-member ko bhi 404: usse pata nahi chalna chahiye ki group exist karta hai
const findMyGroup = async (req, res) => {
  const group = mongoose.isValidObjectId(req.params.id)
    ? await Chat.findOne({ _id: req.params.id, isGroup: true, users: req.user._id })
    : null;

  if (!group) res.status(404).json({ message: "Group not found" });
  return group;
};

const isAdmin = (group, userId) => group.admin?.equals(userId);

const sendGroup = async (res, chatId, userId, status = 200) => {
  const group = await Chat.findById(chatId).populate("users", "name profilePic").lean();
  res.status(status).json(formatChat(group, userId));
};

export const createGroup = TryCatch(async (req, res) => {
  const name = cleanName(req.body.name);
  const myId = req.user._id.toString();

  if (!name || name.length > MAX_NAME)
    return res.status(400).json({
      message: `Group name must be 1 to ${MAX_NAME} characters`,
    });

  if (
    !Array.isArray(req.body.users) ||
    !req.body.users.every((id) => typeof id === "string" && mongoose.isValidObjectId(id))
  )
    return res.status(400).json({ message: "Please give valid members" });

  // Duplicate ids aur khud ko hatao
  const others = [...new Set(req.body.users)].filter((id) => id !== myId);

  if (others.length < 2)
    return res.status(400).json({ message: "Add at least 2 other people" });

  if (others.length + 1 > MAX_MEMBERS)
    return res.status(400).json({
      message: `A group can have at most ${MAX_MEMBERS} members`,
    });

  const found = await User.countDocuments({ _id: { $in: others } });
  if (found !== others.length)
    return res.status(400).json({ message: "Some users do not exist" });

  const group = await Chat.create({
    isGroup: true,
    name,
    admin: myId,
    users: [myId, ...others],
  });

  io.to(others).emit("chatUpdated", group._id);
  await Promise.all(
    others.map((recipient) =>
      notify({ recipient, sender: myId, type: "group", chat: group._id, text: name })
    )
  );

  await sendGroup(res, group._id, req.user._id, 201);
});

export const getGroupMessages = TryCatch(async (req, res) => {
  const group = await findMyGroup(req, res);
  if (!group) return;

  const messages = await getMessagePage(group._id, req.query.before);
  await Messages.populate(messages, { path: "sender", select: "name profilePic" });

  res.json(messages);
});

export const sendGroupMessage = TryCatch(async (req, res) => {
  const { message } = req.body;

  if (typeof message !== "string" || !message.trim())
    return res.status(400).json({ message: "Message cannot be empty" });

  const group = await findMyGroup(req, res);
  if (!group) return;

  const newMessage = await Messages.create({
    chatId: group._id,
    sender: req.user._id,
    text: message,
  });
  await newMessage.populate("sender", "name profilePic");

  await group.updateOne({
    latestMessage: { text: message, sender: req.user._id },
  });

  const others = group.users.filter((id) => !id.equals(req.user._id));
  if (others.length) io.to(rooms(others)).emit("newMessage", newMessage);

  res.status(201).json(newMessage);
});

export const renameGroup = TryCatch(async (req, res) => {
  const name = cleanName(req.body.name);

  if (!name || name.length > MAX_NAME)
    return res.status(400).json({
      message: `Group name must be 1 to ${MAX_NAME} characters`,
    });

  const group = await findMyGroup(req, res);
  if (!group) return;

  if (!isAdmin(group, req.user._id))
    return res.status(403).json({ message: "Only the admin can rename the group" });

  await group.updateOne({ name });

  io.to(rooms(group.users)).emit("chatUpdated", group._id);
  await sendGroup(res, group._id, req.user._id);
});

export const addMember = TryCatch(async (req, res) => {
  const { userId } = req.body;

  if (typeof userId !== "string" || !mongoose.isValidObjectId(userId))
    return res.status(400).json({ message: "Please give a valid user" });

  const group = await findMyGroup(req, res);
  if (!group) return;

  if (!isAdmin(group, req.user._id))
    return res.status(403).json({ message: "Only the admin can add members" });

  if (group.users.some((id) => id.equals(userId)))
    return res.status(400).json({ message: "Already in the group" });

  if (group.users.length >= MAX_MEMBERS)
    return res.status(400).json({
      message: `A group can have at most ${MAX_MEMBERS} members`,
    });

  if (!(await User.exists({ _id: userId })))
    return res.status(404).json({ message: "User not found" });

  await group.updateOne({ $addToSet: { users: userId } });

  io.to([...rooms(group.users), userId]).emit("chatUpdated", group._id);
  await notify({
    recipient: userId,
    sender: req.user._id,
    type: "group",
    chat: group._id,
    text: group.name,
  });

  await sendGroup(res, group._id, req.user._id);
});

// Admin kisi ko bhi hata sakta hai; baaki members sirf khud ko (leave)
export const removeMember = TryCatch(async (req, res) => {
  const group = await findMyGroup(req, res);
  if (!group) return;

  const { userId } = req.params;
  const leaving = req.user._id.equals(userId);

  if (!leaving && !isAdmin(group, req.user._id))
    return res.status(403).json({ message: "Only the admin can remove members" });

  if (!group.users.some((id) => id.equals(userId)))
    return res.status(404).json({ message: "User is not in the group" });

  const remaining = group.users.filter((id) => !id.equals(userId));

  if (!remaining.length) {
    // Aakhri member bhi gaya: khaali group aur uske messages mat rakho
    await Promise.all([
      Messages.deleteMany({ chatId: group._id }),
      group.deleteOne(),
    ]);
    await removeNotifications({ chat: group._id });
  } else {
    const update = { $pull: { users: userId } };
    // Admin gaya toh sabse purana member naya admin banta hai
    if (isAdmin(group, userId)) update.$set = { admin: remaining[0] };
    await group.updateOne(update);
    await removeNotifications({ chat: group._id, recipient: userId });
  }

  io.to(rooms(group.users)).emit("chatUpdated", group._id);

  if (leaving) return res.json({ message: "You left the group" });
  await sendGroup(res, group._id, req.user._id);
});
