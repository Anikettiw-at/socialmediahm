import express from "express";
import { isAuth } from "../middlewares/isAuth.js";
import {
  getAllMessages,
  getChats,
  markSeen,
  sendMessage,
} from "../controllers/messageControllers.js";
import { messageSchema, validate } from "../middlewares/validate.js";

const router = express.Router();

router.post("/", isAuth, validate(messageSchema), sendMessage);
router.get("/chats", isAuth, getChats); // "/:id" se pehle hona zaroori hai
router.put("/seen/:id", isAuth, markSeen);
router.get("/:id", isAuth, getAllMessages);

export default router;
