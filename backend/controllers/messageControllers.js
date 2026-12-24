import { Chat } from "../models/ChatModel.js";
import { Messages } from "../models/Messages.js";
import { io } from "../socket/socket.js";
import { formatChat } from "../utils/formatChat.js";
import TryCatch from "../utils/Trycatch.js";

// Group me bhi dono log ho sakte hain, isliye one-to-one chat dhundte waqt groups ko chhodo
const directChat = (a, b) => ({ users: { $all: [a, b] }, isGroup: { $ne: true } });

export const getMyChats = TryCatch(async (req, res) => {
  const chats = await Chat.find({ users: req.user._id })
    .sort({ updatedAt: -1 })
    .populate("users", "name profilePic")
    .lean();

  res.json(chats.map((chat) => formatChat(chat, req.user._id)));
});

export const sendMessage = TryCatch(async (req, res) => {
  const { recieverId, message } = req.body;

  const senderId = req.user._id;

  if (!recieverId)
    return res.status(400).json({
      message: "Please give reciever id",
    });

  if (typeof message !== "string" || !message.trim())
    return res.status(400).json({
      message: "Message cannot be empty",
    });

  if (recieverId.toString() === senderId.toString())
    return res.status(400).json({
      message: "You can't message yourself",
    });

  let chat = await Chat.findOne(directChat(senderId, recieverId));

  if (!chat) {
    chat = new Chat({
      users: [senderId, recieverId],
      latestMessage: {
        text: message,
        sender: senderId,
      },
    });

    await chat.save();
  }

  const newMessage = new Messages({
    chatId: chat._id,
    sender: senderId,
    text: message,
  });

  await newMessage.save();

  await chat.updateOne({
    latestMessage: {
      text: message,
      sender: senderId,
    },
  });

  // Receiver ke saare open tabs (uske userId room) ko message bhejo; offline ho toh koi effect nahi
  io.to(recieverId.toString()).emit("newMessage", newMessage);

  res.status(201).json(newMessage);
});

export const getAllMessages = TryCatch(async (req, res) => {
  const { id } = req.params;
  const userId = req.user._id;

  const chat = await Chat.findOne(directChat(userId, id));

  if (!chat)
    return res.status(404).json({
      message: "No Chat with these users",
    });

  const messages = await Messages.find({
    chatId: chat._id,
  });

  res.json(messages);
});
