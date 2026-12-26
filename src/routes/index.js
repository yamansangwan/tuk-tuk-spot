const express = require("express");
const healthRoutes = require("./health.routes");
const authRoutes = require("./auth.routes");
const spotsRoutes = require("./spots.routes");
const reviewsRoutes = require("./reviews.routes");
const transitRoutes = require("./transit.routes");
const adminRoutes = require("./admin.routes");

const router = express.Router();

// Central API router mounted at /api in app.js
router.use("/health", healthRoutes);
router.use("/auth", authRoutes);
router.use("/spots", spotsRoutes);
router.use("/reviews", reviewsRoutes);
router.use("/transit", transitRoutes);
router.use("/admin", adminRoutes);

module.exports = router;
