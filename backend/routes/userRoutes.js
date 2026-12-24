import express from "express";
import { isAuth } from "../middlewares/isAuth.js";
import {
  followandUnfollowUser,
  myProfile,
  searchUsers,
  updatePassword,
  updateProfile,
  userFollowerandFollowingData,
  userProfile,
} from "../controllers/userControllers.js";
import { uploadImage } from "../middlewares/multer.js";
import { updatePasswordSchema, updateProfileSchema, validate } from "../middlewares/validate.js";

const router = express.Router();

router.get("/me", isAuth, myProfile);
// "/all" ko "/:id" se pehle rakhna zaroori hai
router.get("/all", isAuth, searchUsers);
router.get("/:id", isAuth, userProfile);
router.post("/:id", isAuth, validate(updatePasswordSchema), updatePassword);
router.put("/:id", isAuth, uploadImage, validate(updateProfileSchema), updateProfile);
router.post("/follow/:id", isAuth, followandUnfollowUser);
router.get("/followdata/:id", isAuth, userFollowerandFollowingData);

export default router;
