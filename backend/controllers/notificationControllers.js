import mongoose from "mongoose";
import { Notification } from "../models/notificationModel.js";
import { populateNotification } from "../utils/notify.js";
import TryCatch from "../utils/Trycatch.js";

const PAGE_SIZE = 20;

// Cursor pagination: ?before=<last notification id> se agla page milta hai
export const getNotifications = TryCatch(async (req, res) => {
  const { before } = req.query;
  const filter = { recipient: req.user._id };

  if (before !== undefined) {
    if (!mongoose.isValidObjectId(before))
      return res.status(400).json({ message: "Invalid cursor" });
    filter._id = { $lt: before };
  }

  // Ek extra mangao taaki pata chale ki aur bachi hain ya nahi
  const [found, unreadCount] = await Promise.all([
    populateNotification(
      Notification.find(filter).sort({ _id: -1 }).limit(PAGE_SIZE + 1)
    ),
    Notification.countDocuments({ recipient: req.user._id, read: false }),
  ]);

  res.json({
    notifications: found.slice(0, PAGE_SIZE),
    hasMore: found.length > PAGE_SIZE,
    unreadCount,
  });
});

export const markAllRead = TryCatch(async (req, res) => {
  await Notification.updateMany(
    { recipient: req.user._id, read: false },
    { $set: { read: true } }
  );

  res.json({ message: "Notifications marked as read" });
});
