import { Router } from "express";
import healthRoutes from "./health.routes.js";
import authRoutes from "./auth.routes.js";
import spotsRoutes from "./spots.routes.js";
import reviewsRoutes from "./reviews.routes.js";
import transitRoutes from "./transit.routes.js";
import adminRoutes from "./admin.routes.js";

const router = Router();

// Central API router mounted at /api in app.js
router.use("/health", healthRoutes);
router.use("/auth", authRoutes);
router.use("/spots", spotsRoutes);
router.use("/reviews", reviewsRoutes);
router.use("/transit", transitRoutes);
router.use("/admin", adminRoutes);

export default router;
