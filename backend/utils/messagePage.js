import mongoose from "mongoose";
import { Messages } from "../models/Messages.js";
import { HttpError } from "../middlewares/errorHandler.js";

const PAGE_SIZE = 50;

// Sabse naye messages, purane se naye ke order me. ?before=<sabse purane message ki id> se
// usse pehle wale milte hain. PAGE_SIZE se kam aaye matlab aur purane messages nahi hain
export const getMessagePage = async (chatId, before) => {
  const filter = { chatId };
  if (before !== undefined) {
    if (!mongoose.isValidObjectId(before)) throw new HttpError(400, "Invalid cursor");
    filter._id = { $lt: before };
  }

  const messages = await Messages.find(filter).sort({ _id: -1 }).limit(PAGE_SIZE);
  return messages.reverse();
};
