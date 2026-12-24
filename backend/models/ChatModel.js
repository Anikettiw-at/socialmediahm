import mongoose from "mongoose";

const chatSchema = new mongoose.Schema(
  {
    users: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    latestMessage: {
      text: String,
      sender: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    },
    // Sirf group chats ke liye. Purani one-to-one chats me ye fields nahi hain
    isGroup: { type: Boolean, default: false },
    name: { type: String, trim: true, maxlength: 50 },
    admin: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

chatSchema.index({ users: 1, updatedAt: -1 });

export const Chat = mongoose.model("Chat", chatSchema);
