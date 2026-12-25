import mongoose from "mongoose";
import { logger } from "../utils/logger.js";

const MAX_DELAY = 30_000;

// Startup pe database down ho toh ruk ruk ke dobara try karo. Ek baar connect hone ke baad
// reconnect khud driver karta hai. Tab tak /api/health 503 deta hai
export const connectDb = async () => {
  for (let delay = 1000; ; delay = Math.min(delay * 2, MAX_DELAY)) {
    try {
      await mongoose.connect(process.env.MONGO_URL, {
        dbName: "YoutubeMernSocial",
      });
      logger.info("Connected to MongoDB");
      return;
    } catch (error) {
      logger.error({ err: error, retryInMs: delay }, "MongoDB connection failed");
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
};
