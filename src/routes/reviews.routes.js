import { Router } from "express";
import { deleteReview } from "../controllers/reviews.controller.js";
import { protect } from "../middlewares/auth.js";

const router = Router();

// DELETE /api/reviews/:reviewId (owner or admin only — enforced in Phase 4)
router.delete("/:reviewId", protect, deleteReview);

export default router;
