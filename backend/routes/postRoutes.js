import express from "express";
import { isAuth } from "../middlewares/isAuth.js";
import {
  commentonPost,
  deleteComment,
  deletePost,
  editCaption,
  getAllPosts,
  getFeed,
  getPostLikes,
  getUserPosts,
  likeUnlikePost,
  newPost,
} from "../controllers/postControllers.js";
import { uploadMedia } from "../middlewares/multer.js";
import {
  commentSchema,
  editCaptionSchema,
  newPostSchema,
  validate,
} from "../middlewares/validate.js";

const router = express.Router();

router.post("/new", isAuth, uploadMedia, validate(newPostSchema), newPost);

router.put("/:id", isAuth, validate(editCaptionSchema), editCaption);
router.delete("/:id", isAuth, deletePost);

router.get("/feed", isAuth, getFeed);
router.get("/user/:id", isAuth, getUserPosts);
router.get("/all", isAuth, getAllPosts); // purana endpoint, ab frontend /feed use karta hai
router.get("/:id", isAuth, getPostLikes);

router.post("/like/:id", isAuth, likeUnlikePost);

router.post("/comment/:id", isAuth, validate(commentSchema), commentonPost);
router.delete("/comment/:id", isAuth, deleteComment);

export default router;
