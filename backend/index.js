import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import cloudinary from "cloudinary";
import { connectDb } from "./database/db.js";
import { server } from "./socket/socket.js";
import "./app.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

dotenv.config({ path: path.resolve(__dirname, "../.env") });

cloudinary.v2.config({
  cloud_name: process.env.Cloudinary_Cloud_Name,
  api_key: process.env.Cloudinary_Api,
  api_secret: process.env.Cloudinary_Secret,
});

const port = process.env.PORT || 7000;

server.listen(port, () => {
  console.log(`Server is running on port ${port}`);
  connectDb();
});
