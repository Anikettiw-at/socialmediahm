// Side-effect module: ise sabse pehle import karo taaki baaki modules load hone se pehle env ready ho
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

dotenv.config({ path: path.resolve(__dirname, "../../.env") });
