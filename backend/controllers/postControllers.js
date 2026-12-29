import { Post } from "../models/postModel.js";
import { User } from "../models/userModel.js";
import TryCatch from "../utils/Trycatch.js";
import getDataUrl from "../utils/urlGenrator.js";
import cloudinary from "cloudinary";
import mongoose from "mongoose";
import { notify, removeNotifications } from "../utils/notify.js";
import { paginate } from "../utils/paginate.js";

// Sirf naam aur photo: feed me dusre users ka email bhejna privacy leak hai
const postPopulate = [
  { path: "owner", select: "name profilePic" },
  { path: "comments.user", select: "name profilePic" },
];

const sendPage = async (req, res, filter) => {
  const { items, nextCursor } = await paginate(Post, filter, req.query, postPopulate);
  res.json({ posts: items, nextCursor });
};

export const newPost = TryCatch(async (req, res) => {
  const { caption } = req.body;

  const ownerId = req.user._id;

  const file = req.file;
  if (!file)
    return res.status(400).json({
      message: "Please upload a file",
    });

  const type = req.query.type;
  if (type !== "post" && type !== "reel")
    return res.status(400).json({
      message: "Type must be post or reel",
    });

  const fileUrl = getDataUrl(file);

  let option;

  if (type === "reel") {
    option = {
      resource_type: "video",
    };
  } else {
    option = {};
  }

  const myCloud = await cloudinary.v2.uploader.upload(fileUrl.content, option);

  const post = await Post.create({
    caption,
    post: {
      id: myCloud.public_id,
      url: myCloud.secure_url,
    },
    owner: ownerId,
    type,
  });

  await post.populate(postPopulate);

  res.status(201).json({
    message: "Post created",
    post,
  });
});

export const deletePost = TryCatch(async (req, res) => {
  const post = await Post.findById(req.params.id);

  if (!post)
    return res.status(404).json({
      message: "No post with this id",
    });

  if (post.owner.toString() !== req.user._id.toString())
    return res.status(403).json({
      message: "Unauthorized",
    });

  // Reels video resource hain; bina resource_type ke Cloudinary unhe delete nahi karta
  await cloudinary.v2.uploader.destroy(post.post.id, {
    resource_type: post.type === "reel" ? "video" : "image",
  });

  await post.deleteOne();
  await User.updateMany({ savedPosts: post._id }, { $pull: { savedPosts: post._id } });
  await removeNotifications({ post: post._id });

  res.json({
    message: "Post Deleted",
  });
});

export const getFeed = TryCatch(async (req, res) => {
  const type = req.query.type === "reel" ? "reel" : "post";
  const filter = { type };
  if (req.query.scope === "following")
    filter.owner = { $in: [...req.user.followings, req.user._id] };

  await sendPage(req, res, filter);
});

export const getTagPosts = TryCatch((req, res) =>
  sendPage(req, res, { tags: req.params.tag.toLowerCase() })
);

export const getSavedPosts = TryCatch((req, res) =>
  sendPage(req, res, { _id: { $in: req.user.savedPosts } })
);

// Pichle 7 din me sabse zyada posts wale hashtags
export const getTrendingTags = TryCatch(async (req, res) => {
  const weekAgo = Math.floor(Date.now() / 1000) - 7 * 24 * 60 * 60;

  const tags = await Post.aggregate([
    { $match: { _id: { $gte: mongoose.Types.ObjectId.createFromTime(weekAgo) } } },
    { $unwind: "$tags" },
    { $group: { _id: "$tags", count: { $sum: 1 } } },
    { $sort: { count: -1, _id: 1 } },
    { $limit: 6 },
  ]);

  res.json(tags.map(({ _id, count }) => ({ tag: _id, count })));
});

export const getPost = TryCatch(async (req, res) => {
  const post = await Post.findById(req.params.id).populate(postPopulate);

  if (!post)
    return res.status(404).json({
      message: "No Post with this id",
    });

  res.json(post);
});

export const saveUnsavePost = TryCatch(async (req, res) => {
  const { id } = req.params;

  if (req.user.savedPosts.some((postId) => postId.equals(id))) {
    await User.updateOne({ _id: req.user._id }, { $pull: { savedPosts: id } });
    return res.json({ message: "Removed from saved", saved: false });
  }

  if (!(await Post.exists({ _id: id })))
    return res.status(404).json({
      message: "No Post with this id",
    });

  await User.updateOne({ _id: req.user._id }, { $addToSet: { savedPosts: id } });
  res.json({ message: "Post saved", saved: true });
});

export const getUserPosts = TryCatch(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id))
    return res.status(400).json({
      message: "Invalid id",
    });

  const all = await Post.find({ owner: req.params.id }).sort({ _id: -1 }).populate(postPopulate);

  res.json({
    posts: all.filter((post) => post.type === "post"),
    reels: all.filter((post) => post.type === "reel"),
  });
});

export const getAllPosts = TryCatch(async (req, res) => {
  const posts = await Post.find({ type: "post" })
    .sort({ createdAt: -1 })
    .limit(50)
    .populate(postPopulate);

  const reels = await Post.find({ type: "reel" })
    .sort({ createdAt: -1 })
    .limit(50)
    .populate(postPopulate);

  res.json({ posts, reels });
});

export const getPostLikes = TryCatch(async (req, res) => {
  const post = await Post.findById(req.params.id).populate(
    "likes",
    "name profilePic"
  );

  if (!post)
    return res.status(404).json({
      message: "No Post with this id",
    });

  res.json({ likes: post.likes });
});

export const likeUnlikePost = TryCatch(async (req, res) => {
  const post = await Post.findById(req.params.id);

  if (!post)
    return res.status(404).json({
      message: "No Post with this id",
    });

  // $pull / $addToSet atomic hain: parallel requests me likes lost ya duplicate nahi honge
  if (post.likes.some((id) => id.equals(req.user._id))) {
    await Post.updateOne({ _id: post._id }, { $pull: { likes: req.user._id } });

    await removeNotifications({ post: post._id, sender: req.user._id, type: "like" });

    res.json({
      message: "Post Unlike",
      liked: false,
    });
  } else {
    await Post.updateOne({ _id: post._id }, { $addToSet: { likes: req.user._id } });

    await notify({ recipient: post.owner, sender: req.user._id, type: "like", post: post._id });

    res.json({
      message: "Post liked",
      liked: true,
    });
  }
});

export const commentonPost = TryCatch(async (req, res) => {
  const { comment, replyTo } = req.body;
  const commentId = new mongoose.Types.ObjectId();
  const newComment = { _id: commentId, user: req.user._id, name: req.user.name, comment };
  const filter = { _id: req.params.id };

  let parent;
  if (replyTo) {
    const target = await Post.findById(req.params.id).select("comments");
    parent = target?.comments.id(replyTo);
    if (!parent)
      return res.status(404).json({
        message: "The comment you are replying to was deleted",
      });

    // Reply ka reply bhi usi main comment ke neeche jata hai
    newComment.replyTo = parent.replyTo || parent._id;
    filter["comments._id"] = newComment.replyTo; // beech me main comment delete ho gaya toh reply save mat karo
  }

  // $push atomic hai: do log ek saath comment karein toh dono save honge
  const post = await Post.findOneAndUpdate(
    filter,
    { $push: { comments: newComment } },
    { returnDocument: "after" }
  ).populate(postPopulate);

  if (!post)
    return res.status(404).json({
      message: "No Post with this id",
    });

  const notification = { sender: req.user._id, post: post._id, commentId, text: comment };
  if (parent) await notify({ ...notification, recipient: parent.user, type: "reply" });
  // Post owner ko ek hi reply ki do notifications na milein
  if (!parent?.user?.equals(post.owner?._id))
    await notify({ ...notification, recipient: post.owner?._id, type: "comment" });

  res.json({
    message: "Comment Added",
    comments: post.comments,
  });
});

export const likeUnlikeComment = TryCatch(async (req, res) => {
  const { id, commentId } = req.params;
  if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(commentId))
    return res.status(400).json({
      message: "Invalid id",
    });

  const me = req.user._id;
  const post = await Post.findById(id).select("comments");
  const comment = post?.comments.id(commentId);

  if (!comment)
    return res.status(404).json({
      message: "Comment not found",
    });

  const liked = !comment.likes.some((userId) => userId.equals(me));
  await Post.updateOne(
    { _id: id, "comments._id": commentId },
    { [liked ? "$addToSet" : "$pull"]: { "comments.$.likes": me } }
  );

  if (liked)
    await notify({
      recipient: comment.user,
      sender: me,
      type: "commentLike",
      post: id,
      commentId,
      text: comment.comment,
    });
  else await removeNotifications({ commentId, sender: me, type: "commentLike" });

  res.json({
    message: liked ? "Comment liked" : "Comment unliked",
    liked,
  });
});

export const deleteComment = TryCatch(async (req, res) => {
  const post = await Post.findById(req.params.id);

  if (!post)
    return res.status(404).json({
      message: "No Post with this id",
    });

  if (!req.query.commentId)
    return res.status(404).json({
      message: "Please give comment id",
    });

  const commentIndex = post.comments.findIndex(
    (item) => item._id.toString() === req.query.commentId.toString()
  );

  if (commentIndex === -1) {
    return res.status(400).json({
      message: "Comment not found",
    });
  }

  const comment = post.comments[commentIndex];

  if (
    post.owner.toString() === req.user._id.toString() ||
    comment.user.toString() === req.user._id.toString()
  ) {
    // Main comment ke saath uski replies bhi jaati hain
    await Post.updateOne(
      { _id: post._id },
      { $pull: { comments: { $or: [{ _id: comment._id }, { replyTo: comment._id }] } } }
    );
    const replies = post.comments.filter((item) => item.replyTo?.equals(comment._id));
    await removeNotifications({ commentId: { $in: [comment, ...replies].map((item) => item._id) } });

    return res.json({
      message: "Comment deleted",
    });
  } else {
    return res.status(403).json({
      message: "You are not allowed to delete this comment",
    });
  }
});

export const editCaption = TryCatch(async (req, res) => {
  const post = await Post.findById(req.params.id);

  if (!post)
    return res.status(404).json({
      message: "No Post with this id",
    });

  if (post.owner.toString() !== req.user._id.toString())
    return res.status(403).json({
      message: "You are not owner of this post",
    });

  post.caption = req.body.caption;

  await post.save();

  res.json({
    message: "post updated",
  });
});
