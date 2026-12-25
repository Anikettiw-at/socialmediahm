import { userFromToken } from "../utils/session.js";
import TryCatch from "../utils/Trycatch.js";

export const isAuth = TryCatch(async (req, res, next) => {
  const { token } = req.cookies;
  if (!token) return res.status(401).json({ message: "Please Login" });

  req.user = await userFromToken(token);
  if (!req.user) return res.status(401).json({ message: "Session expired, please login" });

  next();
});
