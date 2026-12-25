import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
    },
    password: {
      type: String,
      required: true,
    },
    gender: {
      type: String,
      required: true,
      enum: ["male", "female"],
    },
    followers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    followings: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    profilePic: {
      id: String,
      url: String,
    },
    bio: { type: String, default: "", maxlength: 160 },
    // Private: sirf khud ko dikhta hai
    savedPosts: [{ type: mongoose.Schema.Types.ObjectId, ref: "Post" }],
    // Badhane se us user ke saare purane login tokens bekaar ho jate hain (utils/session.js)
    tokenVersion: { type: Number, default: 0 },
  },
  {
    timestamps: true,
    // Response (res.json) me password hash kabhi client tak na jaye
    toJSON: {
      transform: (doc, ret) => {
        delete ret.password;
        delete ret.tokenVersion;
        return ret;
      },
    },
  }
);

// Post delete hone pe use sabke saved se hatane ke liye
userSchema.index({ savedPosts: 1 });

export const User = mongoose.model("User", userSchema);
