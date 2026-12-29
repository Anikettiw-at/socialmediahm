import { z } from "zod";

// Body ko schema se check karta hai. Strings hi allow hone se { "$ne": null } jaise
// NoSQL operator objects bhi query tak nahi pahunchte.
export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body ?? {});
  if (!result.success)
    return res.status(400).json({ message: result.error.issues[0].message });

  req.body = result.data;
  next();
};

const text = (label, max) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} must be under ${max} characters`);

// bcrypt sirf pehle 72 bytes hash karta hai, isliye usse lamba password reject
const newPassword = z
  .string({ error: "Password is required" })
  .min(6, "Password must be at least 6 characters")
  .refine((value) => Buffer.byteLength(value) <= 72, "Password is too long");

const caption = z
  .string({ error: "Caption must be text" })
  .trim()
  .max(2200, "Caption must be under 2200 characters");

export const registerSchema = z.object({
  name: text("Name", 50),
  email: z.string({ error: "Email is required" }).trim().toLowerCase().pipe(z.email("Please give a valid email")),
  password: newPassword,
  gender: z.enum(["male", "female"], { error: "Please select a gender" }),
});

// Yahan password length check nahi, taaki purane accounts login kar sakein
export const loginSchema = z.object({
  email: text("Email", 254),
  password: z.string({ error: "Password is required" }).min(1, "Password is required"),
});

export const updateProfileSchema = z.object({
  name: text("Name", 50).optional(),
  bio: z
    .string({ error: "Bio must be text" })
    .trim()
    .max(160, "Bio must be under 160 characters")
    .optional(),
});

export const updatePasswordSchema = z.object({
  oldPassword: z.string({ error: "Please give old password" }).min(1, "Please give old password"),
  newPassword,
});

export const newPostSchema = z.object({ caption: caption.optional() });
export const editCaptionSchema = z.object({ caption });
export const commentSchema = z.object({
  comment: text("Comment", 1000),
  replyTo: z.string({ error: "Invalid comment id" }).regex(/^[0-9a-f]{24}$/i, "Invalid comment id").optional(),
});
export const messageSchema = z.object({
  recieverId: text("Receiver", 24),
  message: text("Message", 5000),
});
