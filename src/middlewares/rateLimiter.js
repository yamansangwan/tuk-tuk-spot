const rateLimit = require("express-rate-limit");

// General API limiter: stops scraping and traffic floods on /api/*
const apiLimiter = rateLimit({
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

// Stricter limiter for login/register routes (anti brute-force)
const authLimiter = rateLimit({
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

// Nominatim must be queried sparingly; the geocoder service also serializes
// upstream requests and caches repeat searches.
const locationSearchLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many location searches. Please try again later.",
    data: null,
  },
});

const locationSuggestionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many address suggestions requested. Please try again shortly.",
    data: null,
  },
});

// Write limiter for spot/review/report submissions (anti-spam)
const writeLimiter = rateLimit({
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

module.exports = {
  apiLimiter,
  authLimiter,
  locationSearchLimiter,
  locationSuggestionLimiter,
  writeLimiter,
};
