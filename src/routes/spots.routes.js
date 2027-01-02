const express = require("express");
const {
  listNearbySpots,
  listAddressSuggestions,
  reverseGeocodeCurrentLocation,
  searchNearbySpots,
  getSpotById,
  createSpot,
  listMySpots,
  updateSpot,
  deleteSpot,
  confirmSpotActive,
} = require("../controllers/spots.controller");
const {
  listReviewsBySpot,
  createReview,
} = require("../controllers/reviews.controller");
const { createReport } = require("../controllers/reports.controller");
const { protect } = require("../middlewares/auth");
const {
  writeLimiter,
  locationSearchLimiter,
  locationSuggestionLimiter,
} = require("../middlewares/rateLimiter");

const router = express.Router();

// Guest-accessible read routes (no login wall to find an auto)
router.get("/", listNearbySpots);
router.get(
  "/suggestions",
  locationSuggestionLimiter,
  listAddressSuggestions
);
router.post(
  "/suggestions",
  locationSuggestionLimiter,
  listAddressSuggestions
);
router.post(
  "/reverse",
  locationSearchLimiter,
  reverseGeocodeCurrentLocation
);
router.get("/search", locationSearchLimiter, searchNearbySpots);
router.post("/search", locationSearchLimiter, searchNearbySpots);
router.get("/mine", protect, listMySpots);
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

module.exports = router;
