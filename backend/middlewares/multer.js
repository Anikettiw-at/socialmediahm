import multer from "multer";
import { HttpError } from "./errorHandler.js";

const MB = 1024 * 1024;

const upload = (kindOf, maxSize) =>
  multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: maxSize, files: 1 },
    fileFilter: (req, file, cb) => {
      const kind = kindOf(req);
      if (file.mimetype.startsWith(`${kind}/`)) return cb(null, true);
      cb(new HttpError(400, `Please upload a valid ${kind} file`));
    },
  }).single("file");

export const uploadImage = upload(() => "image", 10 * MB);

// File memory me aati hai, isliye limit zaroori hai
export const uploadMedia = upload((req) => (req.query.type === "reel" ? "video" : "image"), 50 * MB);
