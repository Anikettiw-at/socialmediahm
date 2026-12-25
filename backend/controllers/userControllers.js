import TryCatch from "../utils/Trycatch.js";
import { User } from "../models/userModel.js";
import getDataUrl from "../utils/urlGenrator.js";
import cloudinary from "cloudinary";
import bcrypt from "bcrypt";
import generateToken from "../utils/generateToken.js";
import { io } from "../socket/socket.js";
import { notify, removeNotifications } from "../utils/notify.js";

export const searchUsers = TryCatch(async (req, res) => {
  // Regex special characters escape karo taaki user apna regex inject na kar sake (ReDoS)
  const search = String(req.query.search || "")
    .slice(0, 50)
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  const users = await User.find({
    name: { $regex: search, $options: "i" },
    _id: { $ne: req.user._id },
  })
    .limit(50)
    .select("name profilePic followers followings"); // email nahi: sabke emails dikhana privacy leak hai

  res.json(users);
});

// Jinhe abhi follow nahi kiya, sabse zyada followers wale pehle
export const getSuggestions = TryCatch(async (req, res) => {
  const users = await User.aggregate([
    { $match: { _id: { $nin: [req.user._id, ...req.user.followings] } } },
    {
      $project: {
        name: 1,
        profilePic: 1,
        followersCount: { $size: { $ifNull: ["$followers", []] } },
      },
    },
    { $sort: { followersCount: -1, _id: -1 } },
    { $limit: 5 },
  ]);

  res.json(users);
});

export const myProfile = TryCatch(async (req, res) => {
  const user = await User.findById(req.user._id).select("-password");

  res.json(user);
});

export const userProfile = TryCatch(async (req, res) => {
  // Email aur saved posts private hain
  const user = await User.findById(req.params.id).select("-password -email -savedPosts");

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
    await removeNotifications({
      recipient: user._id,
      sender: loggedInUserId,
      type: "follow",
    });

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

  const { name, bio } = req.body;

  if (name) {
    user.name = name;
  }
  if (bio !== undefined) user.bio = bio;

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

  user.tokenVersion = (user.tokenVersion || 0) + 1;

  await user.save();

  // Baaki sab devices logout ho gaye; is device ko naya token do.
  // Khule sockets bhi kaato: is device ka naye token se wapas jud jayega, baaki ke nahi
  generateToken(user, res);
  res.on("finish", () => io.in(user._id.toString()).disconnectSockets());

  res.json({
    message: "Password Updated",
  });
});
