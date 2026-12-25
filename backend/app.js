// Express app ka setup. Server start index.js karta hai, isliye tests ise bina port khole import kar sakte hain.
import express from "express";
import cloudinary from "cloudinary";
import cookieParser from "cookie-parser";
import cors from "cors";
import compression from "compression";
import { randomUUID } from "node:crypto";
import pinoHttp from "pino-http";
import helmet from "helmet";
import mongoose from "mongoose";
import { app, server, io } from "./socket/socket.js";
import { corsOrigin } from "./utils/allowedOrigins.js";
import { logger } from "./utils/logger.js";
import rateLimit from "./middlewares/rateLimit.js";
import { errorHandler, notFound } from "./middlewares/errorHandler.js";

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

// Render ek proxy ke peeche hai: iske bina har user ka req.ip same dikhta aur rate limit sab pe lagti
app.set("trust proxy", 1);

// Har request ko id milti hai: user "requestId" bataye toh wahi log line mil jati hai.
// Headers log nahi hote, warna login cookie logs me chali jati
app.use(
  pinoHttp({
    logger,
    genReqId: (req, res) => {
      const id = randomUUID();
      res.setHeader("X-Request-Id", id);
      return id;
    },
    autoLogging: { ignore: (req) => req.url === "/api/health" },
    serializers: {
      req: ({ id, method, url }) => ({ id, method, url }),
      res: ({ statusCode }) => ({ statusCode }),
    },
  })
);

app.use(helmet());
app.use(compression());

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
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

// Poore API pe ek badi limit; login, posts, messages waghera pe alag se choti limits hain
app.use("/api", rateLimit({ windowMs: 60 * 1000, max: 600 }));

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

app.get("/api/health", (req, res) => {
  const dbUp = mongoose.connection.readyState === 1;
  res.status(dbUp ? 200 : 503).json({ status: dbUp ? "ok" : "unavailable" });
});

// Ye dono sabse aakhir me rehne chahiye
app.use(notFound);
app.use(errorHandler);

export { app, server, io };
