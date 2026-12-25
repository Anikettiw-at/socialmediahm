import "./config/env.js";
import mongoose from "mongoose";
import { io, server } from "./app.js";
import { connectDb } from "./database/db.js";
import { logger } from "./utils/logger.js";

const port = process.env.PORT || 7000;
const SHUTDOWN_TIMEOUT = 10_000;

server.listen(port, () => {
  logger.info(`Server is running on port ${port}`);
  connectDb();
});

// Deploy ya restart pe chal rahi requests poori hone do, phir band karo
let stopping = false;
const shutdown = async (reason, code = 0) => {
  if (stopping) return;
  stopping = true;
  logger.info({ reason }, "Shutting down");

  // Koi request atak jaye toh bhi process hamesha band ho
  setTimeout(() => process.exit(1), SHUTDOWN_TIMEOUT).unref();

  await io.close(); // sockets aur HTTP server dono band karta hai
  await mongoose.disconnect();
  process.exit(code);
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

// Aise error ke baad app ki state pe bharosa nahi: log karo aur hosting ko restart karne do
for (const event of ["uncaughtException", "unhandledRejection"])
  process.on(event, (error) => {
    logger.fatal({ err: error }, event);
    shutdown(event, 1);
  });
