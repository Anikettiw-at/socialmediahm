import { Notification } from "../models/Notification.js";
import TryCatch from "../utils/Trycatch.js";
import { notificationPopulate } from "../utils/notify.js";
import { paginate } from "../utils/paginate.js";

export const getNotifications = TryCatch(async (req, res) => {
  const recipient = req.user._id;

  const [{ items, nextCursor }, unreadCount] = await Promise.all([
    paginate(Notification, { recipient }, req.query, notificationPopulate),
    Notification.countDocuments({ recipient, read: false }),
  ]);

  res.json({ notifications: items, nextCursor, unreadCount });
});

export const markAllRead = TryCatch(async (req, res) => {
  await Notification.updateMany({ recipient: req.user._id, read: false }, { read: true });

  res.json({ message: "Notifications marked as read" });
});
