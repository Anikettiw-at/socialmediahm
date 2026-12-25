import express from "express";
import { isAuth } from "../middlewares/isAuth.js";
import {
  getAllMessages,
  getMyChats,
  markSeen,
  sendMessage,
} from "../controllers/messageControllers.js";
import {
  addMember,
  createGroup,
  getGroupMessages,
  removeMember,
  renameGroup,
  sendGroupMessage,
} from "../controllers/groupControllers.js";

import { messageLimit } from "../middlewares/rateLimit.js";
import { messageSchema, validate } from "../middlewares/validate.js";

const router = express.Router();

// "/chats" ko "/:id" se pehle rakhna zaroori hai
router.get("/chats", isAuth, getMyChats);

router.post("/group", isAuth, createGroup);
router.get("/group/:id", isAuth, getGroupMessages);
router.post("/group/:id", isAuth, messageLimit, sendGroupMessage);
router.put("/group/:id", isAuth, renameGroup);
router.post("/group/:id/members", isAuth, addMember);
router.delete("/group/:id/members/:userId", isAuth, removeMember);

router.put("/seen/:id", isAuth, markSeen);
router.post("/", isAuth, messageLimit, validate(messageSchema), sendMessage);
router.get("/:id", isAuth, getAllMessages);

export default router;
