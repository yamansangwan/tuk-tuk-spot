import { Router } from "express";
import {
  register,
  login,
  logout,
  refreshSession,
  getCurrentUser,
} from "../controllers/auth.controller.js";
import { protect } from "../middlewares/auth.js";
import { authLimiter } from "../middlewares/rateLimiter.js";

const router = Router();

// Public auth endpoints (strict rate limit against brute-force attacks)
router.post("/register", authLimiter, register);
router.post("/login", authLimiter, login);
router.post("/logout", logout);
router.post("/refresh", authLimiter, refreshSession);

// Protected endpoint — returns currently logged-in user
router.get("/me", protect, getCurrentUser);

export default router;
