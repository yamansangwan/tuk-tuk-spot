import { Router } from "express";
import {
  listNearbySpots,
  getSpotById,
  createSpot,
  updateSpot,
  deleteSpot,
  confirmSpotActive,
} from "../controllers/spots.controller.js";
import {
  listReviewsBySpot,
  createReview,
} from "../controllers/reviews.controller.js";
import { createReport } from "../controllers/reports.controller.js";
import { protect } from "../middlewares/auth.js";
import { writeLimiter } from "../middlewares/rateLimiter.js";

const router = Router();

// Guest-accessible read routes (no login wall to find an auto!)
router.get("/", listNearbySpots);
router.get("/:id", getSpotById);
router.get("/:id/reviews", listReviewsBySpot);

// Authenticated write routes (rate-limited against spam)
router.post("/", protect, writeLimiter, createSpot);
router.patch("/:id", protect, writeLimiter, updateSpot);
router.delete("/:id", protect, deleteSpot);
router.post("/:id/confirm", protect, writeLimiter, confirmSpotActive);

// Nested review & report actions for a specific spot
router.post("/:id/reviews", protect, writeLimiter, createReview);
router.post("/:id/reports", protect, writeLimiter, createReport);

export default router;
