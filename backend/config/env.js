// Side-effect module: ise sabse pehle import karo taaki baaki modules load hone se pehle env ready ho
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const missing = (names) => names.filter((name) => !process.env[name]);

// Inke bina app chal hi nahi sakta: pehli request pe ajeeb error aane se accha abhi ruk jao
const required = missing(["MONGO_URL", "JWT_SEC"]);
if (required.length) {
  console.error(`Missing environment variables: ${required.join(", ")}. See .env.example`);
  process.exit(1);
}

const optional = missing([
  "Cloudinary_Cloud_Name",
  "Cloudinary_Api",
  "Cloudinary_Secret",
  "GEMINI_API_KEY",
]);
if (optional.length)
  console.warn(`Uploads or AI captions will not work, missing: ${optional.join(", ")}`);
