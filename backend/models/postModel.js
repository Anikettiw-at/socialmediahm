import mongoose from "mongoose";
import { extractTags } from "../utils/hashtags.js";

const postSchema = new mongoose.Schema({
  caption: String,

  // Caption ke hashtags, save hone pe apne aap bante hain
  tags: [String],

  post: {
    id: String,
    url: String,
  },

  type: {
    type: String,
    required: true,
  },

  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },

  createdAt: {
    type: Date,
    default: Date.now,
  },

  likes: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  ],

  comments: [
    {
      user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
      name: {
        type: String,
        required: true,
      },
      comment: {
        type: String,
        required: true,
      },
    },
  ],
});

postSchema.index({ type: 1, _id: -1 });
postSchema.index({ owner: 1, _id: -1 });
postSchema.index({ tags: 1, _id: -1 });

postSchema.pre("save", function () {
  if (this.isModified("caption")) this.tags = extractTags(this.caption);
});

export const Post = mongoose.model("Post", postSchema);
