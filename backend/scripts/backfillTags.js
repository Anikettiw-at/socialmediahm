// Ek baar chalao: hashtags feature se pehle ki posts me tags bharta hai.
//   npm run backfill:tags
// Dobara chalana safe hai
import "../config/env.js";
import mongoose from "mongoose";
import { connectDb } from "../database/db.js";
import { Post } from "../models/postModel.js";
import { extractTags } from "../utils/hashtags.js";

await connectDb();

let updated = 0;
for await (const post of Post.find({ caption: /#/ }).select("caption")) {
  const { modifiedCount } = await Post.updateOne(
    { _id: post._id },
    { tags: extractTags(post.caption) }
  );
  updated += modifiedCount;
}

console.log(`Updated ${updated} posts`);
await mongoose.disconnect();
