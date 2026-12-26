const express = require("express");
const { deleteReview } = require("../controllers/reviews.controller");
const { protect } = require("../middlewares/auth");

const router = express.Router();

// DELETE /api/reviews/:reviewId (owner or admin only — Phase 4)
router.delete("/:reviewId", protect, deleteReview);

module.exports = router;
