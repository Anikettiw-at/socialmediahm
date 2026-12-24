import TryCatch from "../utils/Trycatch.js";
import { User } from "../models/userModel.js";
import getDataUrl from "../utils/urlGenrator.js";
import cloudinary from "cloudinary";
import bcrypt from "bcrypt";
import { notify, removeNotification } from "../utils/notify.js";

export const myProfile = TryCatch(async (req, res) => {
  const user = await User.findById(req.user._id).select("-password");

  res.json(user);
});

// Email yahan nahi bhejte: search result me sabke emails dikhana privacy leak hai
export const getAllUsers = TryCatch(async (req, res) => {
  // Regex special characters escape karo taaki user apna regex inject na kar sake (ReDoS)
  const search = String(req.query.search || "")
    .slice(0, 50)
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  const users = await User.find({
    name: { $regex: search, $options: "i" },
    _id: { $ne: req.user._id },
  }).select("name profilePic followers followings");

  res.json(users);
});

export const userProfile = TryCatch(async (req, res) => {
  const user = await User.findById(req.params.id).select("-password");

  if (!user)
    return res.status(404).json({
      message: "No User with is id",
    });

  res.json(user);
});

export const followandUnfollowUser = TryCatch(async (req, res) => {
  const user = await User.findById(req.params.id);
  const loggedInUserId = req.user._id;

  if (!user)
    return res.status(404).json({
      message: "No User with is id",
    });

  if (user._id.equals(loggedInUserId))
    return res.status(400).json({
      message: "You can't follow yourself",
    });

  // $pull / $addToSet atomic hain: double-click ya parallel requests se duplicate/lost entries nahi banengi
  if (user.followers.some((id) => id.equals(loggedInUserId))) {
    await Promise.all([
      User.updateOne({ _id: loggedInUserId }, { $pull: { followings: user._id } }),
      User.updateOne({ _id: user._id }, { $pull: { followers: loggedInUserId } }),
    ]);

    await removeNotification({ recipient: user._id, sender: loggedInUserId, type: "follow" });

    res.json({
      message: "User Unfollowed",
    });
  } else {
    await Promise.all([
      User.updateOne({ _id: loggedInUserId }, { $addToSet: { followings: user._id } }),
      User.updateOne({ _id: user._id }, { $addToSet: { followers: loggedInUserId } }),
    ]);

    await notify({ recipient: user._id, sender: loggedInUserId, type: "follow" });

    res.json({
      message: "User Followed",
    });
  }
});

export const userFollowerandFollowingData = TryCatch(async (req, res) => {
  const user = await User.findById(req.params.id)
    .select("-password")
    .populate("followers", "name profilePic")
    .populate("followings", "name profilePic");

  if (!user)
    return res.status(404).json({
      message: "No User with is id",
    });

  const followers = user.followers;
  const followings = user.followings;

  res.json({
    followers,
    followings,
  });
});

export const updateProfile = TryCatch(async (req, res) => {
  const user = await User.findById(req.user._id);

  const { name } = req.body;

  if (name) {
    user.name = name;
  }

  const file = req.file;
  if (file) {
    const fileUrl = getDataUrl(file);

    const oldPicId = user.profilePic?.id;
    const myCloud = await cloudinary.v2.uploader.upload(fileUrl.content);
    user.profilePic = { id: myCloud.public_id, url: myCloud.secure_url };
    await user.save();

    // Purani photo sabse aakhir me hatao: upload fail ho toh user ki photo gayab na ho
    if (oldPicId) await cloudinary.v2.uploader.destroy(oldPicId);
  } else {
    await user.save();
  }

  res.json({
    message: "Profile updated",
  });
});

export const updatePassword = TryCatch(async (req, res) => {
  const user = await User.findById(req.user._id);

  const { oldPassword, newPassword } = req.body;

  const comparePassword = await bcrypt.compare(oldPassword, user.password);

  if (!comparePassword)
    return res.status(400).json({
      message: "Wrong old password",
    });

  user.password = await bcrypt.hash(newPassword, 10);

  await user.save();

  res.json({
    message: "Password Updated",
  });
});
