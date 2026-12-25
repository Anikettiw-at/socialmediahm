import mongoose from "mongoose";
import { HttpError } from "../middlewares/errorHandler.js";

// Cursor pagination: skip() ki tarah purane documents scan nahi karta, aur beech me
// naya item aa jaye toh bhi duplicates nahi aate. ObjectId time ke order me hote hain.
export const paginate = async (model, filter, { cursor, limit }, populate) => {
  const size = Math.min(Math.max(Number.parseInt(limit, 10) || 10, 1), 30);

  const query = { ...filter };
  if (cursor) {
    if (!mongoose.isValidObjectId(cursor)) throw new HttpError(400, "Invalid cursor");
    query._id = { ...filter._id, $lt: cursor };
  }

  // Ek extra item mangao: mil gaya matlab agla page hai
  const items = await model.find(query).sort({ _id: -1 }).limit(size + 1).populate(populate);
  const hasMore = items.length > size;
  if (hasMore) items.pop();

  return { items, nextCursor: hasMore ? items.at(-1)._id : null };
};
