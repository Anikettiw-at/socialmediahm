// Express app ka setup. Server start index.js karta hai, isliye tests ise bina port khole import kar sakte hain.
import express from "express";
import cloudinary from "cloudinary";
import cookieParser from "cookie-parser";
import cors from "cors";
import { app, server, io } from "./socket/socket.js";
import { corsOrigin } from "./utils/allowedOrigins.js";

import userRoutes from "./routes/userRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import postRoutes from "./routes/postRoutes.js";
import messageRoutes from "./routes/messageRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";

cloudinary.v2.config({
  cloud_name: process.env.Cloudinary_Cloud_Name,
  api_key: process.env.Cloudinary_Api,
  api_secret: process.env.Cloudinary_Secret,
});

// CORS: sirf whitelisted frontends (utils/allowedOrigins.js)
app.use(
  cors({
    origin: corsOrigin,
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With", "Accept"],
  })
);

// Body parsing routes se pehle hona chahiye
app.use(express.json());
app.use(cookieParser());

app.use("/api/auth", authRoutes);
app.use("/api/user", userRoutes);
app.use("/api/post", postRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/ai", aiRoutes);

// Deployment status check
app.get("/", (req, res) => {
  res.send("Backend is running successfully!");
});

export { app, server, io };
