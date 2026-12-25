import { Server } from "socket.io";
import http from "http";
import express from "express";
import cookie from "cookie";
import { userFromToken } from "../utils/session.js";
import { corsOrigin } from "../utils/allowedOrigins.js";

const app = express();

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: corsOrigin,
    methods: ["GET", "POST"],
    credentials: true, // handshake ke saath token cookie aane do
  },
});

// userId -> Set of socketIds (ek user ke multiple tabs/devices ho sakte hain)
const userSockets = new Map();

const getOnlineUsers = () => [...userSockets.keys()];

// Handshake pe JWT cookie verify karo; client ki bheji hui userId pe trust nahi karna
io.use(async (socket, next) => {
  try {
    const { token } = cookie.parse(socket.handshake.headers.cookie || "");
    if (!token) return next(new Error("Unauthorized"));

    const user = await userFromToken(token);
    if (!user) return next(new Error("Unauthorized"));

    socket.userId = user._id.toString();
    next();
  } catch (error) {
    next(new Error("Unauthorized"));
  }
});

io.on("connection", (socket) => {
  const userId = socket.userId;

  // Har user apne userId wale room me join karta hai, messages us room pe emit hote hain
  socket.join(userId);

  if (!userSockets.has(userId)) userSockets.set(userId, new Set());
  userSockets.get(userId).add(socket.id);

  io.emit("getOnlineUser", getOnlineUsers());

  // Typing sirf saamne wale user ko jata hai; "from" server lagata hai taaki koi fake na kar sake
  socket.on("typing", (data) => {
    if (typeof data?.to !== "string") return;
    socket.to(data.to).emit("typing", { from: userId, isTyping: Boolean(data.isTyping) });
  });

  socket.on("disconnect", () => {
    const sockets = userSockets.get(userId);
    sockets?.delete(socket.id);
    // Offline tabhi jab user ka aakhri tab bhi band ho jaye
    if (!sockets?.size) userSockets.delete(userId);
    io.emit("getOnlineUser", getOnlineUsers());
  });
});

export { io, server, app };
