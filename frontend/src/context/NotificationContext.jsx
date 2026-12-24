import axios from "axios";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { UserData } from "./UserContext";
import { SocketData } from "./SocketContext";
import { notificationText } from "../utils/notificationText";

const NotificationContext = createContext();

export const NotificationContextProvider = ({ children }) => {
  const { user } = UserData();
  const { socket } = SocketData();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = useCallback(async () => {
    try {
      const { data } = await axios.get("/api/notifications");
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
      setHasMore(data.hasMore);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Login ya account switch pe naye user ki notifications lao
  useEffect(() => {
    setNotifications([]);
    setUnreadCount(0);
    setHasMore(false);
    if (!user?._id) return;
    setLoading(true);
    fetchNotifications();
  }, [user?._id, fetchNotifications]);

  useEffect(() => {
    if (!socket) return;

    const handleNew = (notification) => {
      setNotifications((prev) => [notification, ...prev]);
      setUnreadCount((count) => count + 1);
      toast(`${notification.sender?.name} ${notificationText(notification)}`, {
        icon: "🔔",
      });
    };

    // Hatayi gayi notification read thi ya unread, isliye count server se lo
    const handleRemoved = () => fetchNotifications();

    // Internet wapas aane pe beech me chhooti notifications lao
    const handleReconnect = () => fetchNotifications();

    socket.on("notification", handleNew);
    socket.on("notificationRemoved", handleRemoved);
    socket.io.on("reconnect", handleReconnect);
    return () => {
      socket.off("notification", handleNew);
      socket.off("notificationRemoved", handleRemoved);
      socket.io.off("reconnect", handleReconnect);
    };
  }, [socket, fetchNotifications]);

  async function loadMore() {
    const last = notifications[notifications.length - 1];
    if (!last) return;
    try {
      const { data } = await axios.get("/api/notifications", {
        params: { before: last._id },
      });
      setNotifications((prev) => [...prev, ...data.notifications]);
      setHasMore(data.hasMore);
    } catch (error) {
      toast.error(error.response?.data?.message || "Something went wrong");
    }
  }

  // List me "new" highlight rehne do, sirf badge hatao; agli baar kholne pe sab read dikhega
  const markAllRead = useCallback(async () => {
    try {
      await axios.put("/api/notifications/read");
      setUnreadCount(0);
    } catch (error) {
      console.log(error);
    }
  }, []);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        hasMore,
        loading,
        loadMore,
        markAllRead,
        fetchNotifications,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const NotificationData = () => useContext(NotificationContext);
