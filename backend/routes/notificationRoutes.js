import express from "express";
import { isAuth } from "../middlewares/isAuth.js";
import {
  getNotifications,
  markAllRead,
} from "../controllers/notificationControllers.js";

const router = express.Router();

router.get("/", isAuth, getNotifications);
router.put("/read", isAuth, markAllRead);

export default router;
