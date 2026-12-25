import { Chat } from "../models/ChatModel.js";
import { Messages } from "../models/Messages.js";
import { User } from "../models/userModel.js";
import { io } from "../socket/socket.js";
import { getMessagePage } from "../utils/messagePage.js";
import { formatChat } from "../utils/formatChat.js";
import TryCatch from "../utils/Trycatch.js";

// Group me bhi dono log ho sakte hain, isliye one-to-one chat dhundte waqt groups ko chhodo
const directChat = (a, b) => ({ users: { $all: [a, b] }, isGroup: { $ne: true } });

export const getMyChats = TryCatch(async (req, res) => {
  const chats = await Chat.find({ users: req.user._id })
    .sort({ updatedAt: -1 })
    .populate("users", "name profilePic")
    .lean();

  // Saare unread counts ek hi query me (har chat ke liye alag query = N+1 problem).
  // Sirf one-to-one: group me "seen" har member ka alag hota, jo abhi track nahi hota
  const counts = await Messages.aggregate([
    {
      $match: {
        chatId: { $in: chats.filter((chat) => !chat.isGroup).map((chat) => chat._id) },
        sender: { $ne: req.user._id },
        seen: false,
      },
    },
    { $group: { _id: "$chatId", count: { $sum: 1 } } },
  ]);
  const unread = new Map(counts.map(({ _id, count }) => [_id.toString(), count]));

  res.json(
    chats.map((chat) => ({
      ...formatChat(chat, req.user._id),
      unreadCount: unread.get(chat._id.toString()) || 0,
    }))
  );
});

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

  res.json(await getMessagePage(chat._id, req.query.before));
});

// :id = dusre user ki id. Uske bheje saare messages seen mark karta hai
export const markSeen = TryCatch(async (req, res) => {
  const otherId = req.params.id;

  const chat = await Chat.findOne(directChat(req.user._id, otherId));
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
