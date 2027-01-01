const express = require("express");
const {
  registerUser,
  loginUser,
  logoutUser,
  refreshSession,
  getCurrentUser,
} = require("../controllers/auth.controller");
const { protect } = require("../middlewares/auth");
// const { authLimiter } = require("../middlewares/rateLimiter"); // Restore before deployment.

const router = express.Router();

// Authentication-specific rate limiting is temporarily disabled for local testing.
router.post("/register", /* authLimiter, */ registerUser);
router.post("/login", /* authLimiter, */ loginUser);
router.post("/logout", logoutUser);
router.post("/refresh", /* authLimiter, */ refreshSession);

// Protected endpoint — returns currently logged-in user
router.get("/me", protect, getCurrentUser);

module.exports = router;
