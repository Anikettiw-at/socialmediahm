import express from "express";
import {
  loginUser,
  logoutUser,
  registerUser,
} from "../controllers/authControllers.js";
import { uploadImage } from "../middlewares/multer.js";
import rateLimit from "../middlewares/rateLimit.js";
import { loginSchema, registerSchema, validate } from "../middlewares/validate.js";

const router = express.Router();

// Password guessing aur spam accounts rokne ke liye
const FIFTEEN_MINUTES = 15 * 60 * 1000;
const loginLimit = rateLimit({ windowMs: FIFTEEN_MINUTES, max: 20 });
const registerLimit = rateLimit({ windowMs: FIFTEEN_MINUTES, max: 20 });

router.post("/register", registerLimit, uploadImage, validate(registerSchema), registerUser);
router.post("/login", loginLimit, validate(loginSchema), loginUser);
router.get("/logout", logoutUser);

export default router;
