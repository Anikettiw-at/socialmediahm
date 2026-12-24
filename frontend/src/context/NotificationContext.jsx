import axios from "axios";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { UserData } from "./UserContext";
import { SocketData } from "./SocketContext";

const NotificationContext = createContext();

export const NotificationContextProvider = ({ children }) => {
  const { user } = UserData();
  const { socket } = SocketData();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [cursor, setCursor] = useState(null);
  const [loading, setLoading] = useState(true);
  const userId = user?._id;

  const refresh = useCallback(async () => {
    try {
      const { data } = await axios.get("/api/notifications", { params: { limit: 20 } });
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
      setCursor(data.nextCursor);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMore = async () => {
    try {
      const { data } = await axios.get("/api/notifications", { params: { limit: 20, cursor } });
      setNotifications((prev) => [...prev, ...data.notifications]);
      setCursor(data.nextCursor);
    } catch (error) {
      console.log(error);
    }
  };

  // Items ka "read" flag local me nahi badalte, taaki page khula rehne tak naye wale highlight rahein
  const markAllRead = useCallback(async () => {
    try {
      await axios.put("/api/notifications/read");
      setUnreadCount(0);
    } catch (error) {
      console.log(error);
    }
  }, []);

  useEffect(() => {
    setNotifications([]);
    setUnreadCount(0);
    setCursor(null);
    if (userId) refresh();
  }, [userId, refresh]);

  useEffect(() => {
    if (!socket) return;

    const handleNew = (notification) => {
      setNotifications((prev) => [notification, ...prev]);
      setUnreadCount((count) => count + 1);
    };

    socket.on("newNotification", handleNew);
    socket.on("notificationsChanged", refresh);
    return () => {
      socket.off("newNotification", handleNew);
      socket.off("notificationsChanged", refresh);
    };
  }, [socket, refresh]);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        loading,
        hasMore: Boolean(cursor),
        loadMore,
        refresh,
        markAllRead,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const NotificationData = () => useContext(NotificationContext);
