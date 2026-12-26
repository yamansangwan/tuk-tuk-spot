const express = require("express");
const {
  getNearbyTransitStops,
  searchLocation,
} = require("../controllers/transit.controller");

const router = express.Router();

// Guest-accessible OpenStreetMap proxy routes (cached in Phase 5)
router.get("/stops", getNearbyTransitStops);
router.get("/search", searchLocation);

module.exports = router;
