// Simple in-memory rate limiter (ek server instance ke liye kaafi hai).
// Multiple instances pe chalana ho toh Redis-based limiter use karna.
const rateLimit = ({ windowMs, max }) => {
  const hits = new Map(); // key -> { count, resetAt }

  // Expired entries hatao, warna har naye IP ke saath Map badhta hi jayega.
  // unref: ye timer akela process ko zinda na rakhe
  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits) if (entry.resetAt <= now) hits.delete(key);
  }, windowMs).unref();

  return (req, res, next) => {
    const key = req.user?._id?.toString() || req.ip;
    const now = Date.now();
    const entry = hits.get(key);

    if (!entry || entry.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (entry.count >= max) {
      const message = "Too many requests, try again later";
      res.set("Retry-After", Math.ceil((entry.resetAt - now) / 1000));
      return res.status(429).json({ message, error: message });
    }

    entry.count++;
    next();
  };
};

// Spam rokne ke liye, har user pe (isAuth ke baad lagao). Normal use me kabhi nahi lagti
const MINUTE = 60 * 1000;
export const postLimit = rateLimit({ windowMs: 10 * MINUTE, max: 20 });
export const commentLimit = rateLimit({ windowMs: MINUTE, max: 30 });
export const messageLimit = rateLimit({ windowMs: MINUTE, max: 60 });
export const likeLimit = rateLimit({ windowMs: MINUTE, max: 120 });
export const followLimit = rateLimit({ windowMs: MINUTE, max: 60 });

export default rateLimit;
