const express = require("express");
const {
  register,
  login,
  logout,
  refreshSession,
  getCurrentUser,
} = require("../controllers/auth.controller");
const { protect } = require("../middlewares/auth");
const { authLimiter } = require("../middlewares/rateLimiter");

const router = express.Router();

// Public auth endpoints (strict rate limit against brute-force attacks)
router.post("/register", authLimiter, register);
router.post("/login", authLimiter, login);
router.post("/logout", logout);
router.post("/refresh", authLimiter, refreshSession);

// Protected endpoint — returns currently logged-in user
router.get("/me", protect, getCurrentUser);

module.exports = router;
