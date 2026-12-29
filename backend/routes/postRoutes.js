import express from "express";
import { isAuth } from "../middlewares/isAuth.js";
import {
  commentonPost,
  deleteComment,
  deletePost,
  editCaption,
  getAllPosts,
  getPost,
  getSavedPosts,
  getTagPosts,
  getTrendingTags,
  saveUnsavePost,
  getFeed,
  getPostLikes,
  getUserPosts,
  likeUnlikeComment,
  likeUnlikePost,
  newPost,
} from "../controllers/postControllers.js";
import { commentLimit, likeLimit, postLimit } from "../middlewares/rateLimit.js";
import { uploadMedia } from "../middlewares/multer.js";
import {
  commentSchema,
  editCaptionSchema,
  newPostSchema,
  validate,
} from "../middlewares/validate.js";

const router = express.Router();

router.post("/new", isAuth, postLimit, uploadMedia, validate(newPostSchema), newPost);

router.put("/:id", isAuth, validate(editCaptionSchema), editCaption);
router.delete("/:id", isAuth, deletePost);

router.get("/feed", isAuth, getFeed);
// Ye sab "/:id" se pehle rehne chahiye
router.get("/saved", isAuth, getSavedPosts);
router.get("/trending", isAuth, getTrendingTags);
router.get("/tag/:tag", isAuth, getTagPosts);
router.get("/single/:id", isAuth, getPost);
router.get("/user/:id", isAuth, getUserPosts);
router.get("/all", isAuth, getAllPosts); // purana endpoint, ab frontend /feed use karta hai
router.get("/:id", isAuth, getPostLikes);

router.post("/save/:id", isAuth, saveUnsavePost);
router.post("/like/:id", isAuth, likeLimit, likeUnlikePost);

router.post("/comment/:id", isAuth, commentLimit, validate(commentSchema), commentonPost);
router.post("/comment/:id/like/:commentId", isAuth, likeLimit, likeUnlikeComment);
router.delete("/comment/:id", isAuth, deleteComment);

export default router;
