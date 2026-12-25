import jwt from "jsonwebtoken";
import { User } from "../models/userModel.js";

// Token se user nikalta hai; token galat, expired ya revoked ho toh null.
// Password badalne pe tokenVersion badhta hai, isliye purane saare tokens bekaar ho jate hain.
// Purane tokens me "v" nahi hai, unhe version 0 maano taaki deploy pe sab logout na hon
export const userFromToken = async (token) => {
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SEC);
  } catch {
    return null;
  }

  const user = await User.findById(decoded.id);
  if (!user || (decoded.v || 0) !== (user.tokenVersion || 0)) return null;
  return user;
};
