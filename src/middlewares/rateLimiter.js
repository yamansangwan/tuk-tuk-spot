import rateLimit from "express-rate-limit";

/**
 * General API rate limiter: protects all /api routes from scraping & floods.
 */
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 200,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests. Please slow down and try again shortly.",
    data: null,
  },
});

/**
 * Stricter limiter for login/register routes to stop brute-force attacks.
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 15,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many authentication attempts. Please try again in 15 minutes.",
    data: null,
  },
});

/**
 * Write limiter for creating spots, reviews, or reports (anti-spam).
 */
export const writeLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  limit: 30,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Hourly submission limit reached. Please try again later.",
    data: null,
  },
});
