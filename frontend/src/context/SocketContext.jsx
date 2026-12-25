import { createContext, useContext, useEffect, useState } from "react";
import io from "socket.io-client";
import { UserData } from "./UserContext";

// Agar Vercel me VITE_BACKEND_URL set hai toh wo uthayega, nahi toh local localhost:7000 le lega
const EndPoint = import.meta.env.VITE_BACKEND_URL || "http://localhost:7000";

const SocketContext = createContext();

export const SocketContextProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const { user } = UserData();

  useEffect(() => {
    // Agar user logged in nahi hai toh socket connect karne ki zaroorat nahi hai
    if (!user?._id) return;

    // Server token cookie se user identify karta hai, isliye cookies bhejna zaroori hai
    const socketInstance = io(EndPoint, {
      withCredentials: true,
    });

    setSocket(socketInstance);

    socketInstance.on("getOnlineUser", (users) => {
      setOnlineUsers(users);
    });

    // Password badalne pe server saare sockets kaat deta hai, aur tab socket.io khud wapas
    // nahi judta. Naye cookie se ye device jud jata hai; logout ho chuke devices reject hote hain
    let retry;
    socketInstance.on("disconnect", (reason) => {
      if (reason === "io server disconnect") retry = setTimeout(() => socketInstance.connect(), 1000);
    });

    return () => {
      clearTimeout(retry);
      if (socketInstance) {
        socketInstance.close();
      }
    };
  }, [user?._id]);

  return (
    <SocketContext.Provider value={{ socket, onlineUsers }}>
      {children}
    </SocketContext.Provider>
  );
};

export const SocketData = () => useContext(SocketContext);