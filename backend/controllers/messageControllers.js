import { Chat } from "../models/ChatModel.js";
import { Messages } from "../models/Messages.js";
import { User } from "../models/userModel.js";
import { io } from "../socket/socket.js";
import TryCatch from "../utils/Trycatch.js";

export const sendMessage = TryCatch(async (req, res) => {
  const { recieverId, message } = req.body;

  const senderId = req.user._id;

  if (recieverId.toString() === senderId.toString())
    return res.status(400).json({
      message: "You can't message yourself",
    });

  if (!(await User.exists({ _id: recieverId })))
    return res.status(404).json({
      message: "No User with this id",
    });

  let chat = await Chat.findOne({
    users: { $all: [senderId, recieverId] },
  });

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

  const chat = await Chat.findOne({
    users: { $all: [userId, id] },
  });

  if (!chat)
    return res.status(404).json({
      message: "No Chat with these users",
    });

  const messages = await Messages.find({
    chatId: chat._id,
  });

  res.json(messages);
});

export const getChats = TryCatch(async (req, res) => {
  const userId = req.user._id;

  const chats = await Chat.find({ users: userId })
    .sort({ updatedAt: -1 })
    .populate({ path: "users", select: "name profilePic" })
    .lean();

  // Saare unread counts ek hi query me (har chat ke liye alag query = N+1 problem)
  const counts = await Messages.aggregate([
    {
      $match: {
        chatId: { $in: chats.map((chat) => chat._id) },
        sender: { $ne: userId },
        seen: false,
      },
    },
    { $group: { _id: "$chatId", count: { $sum: 1 } } },
  ]);
  const unread = new Map(counts.map(({ _id, count }) => [_id.toString(), count]));

  res.json(
    chats.map((chat) => ({
      ...chat,
      users: chat.users.filter((user) => !user._id.equals(userId)),
      unreadCount: unread.get(chat._id.toString()) || 0,
    }))
  );
});

// :id = dusre user ki id. Uske bheje saare messages seen mark karta hai
export const markSeen = TryCatch(async (req, res) => {
  const userId = req.user._id;
  const otherId = req.params.id;

  const chat = await Chat.findOne({ users: { $all: [userId, otherId] } });
  if (!chat)
    return res.status(404).json({
      message: "No Chat with these users",
    });

  const { modifiedCount } = await Messages.updateMany(
    { chatId: chat._id, sender: otherId, seen: false },
    { seen: true }
  );

  // Sender ko live "Seen" dikhao
  if (modifiedCount) io.to(otherId).emit("messagesSeen", { chatId: chat._id });

  res.json({ message: "Messages seen" });
});
