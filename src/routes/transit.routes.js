import { Router } from "express";
import {
  getNearbyTransitStops,
  searchLocation,
} from "../controllers/transit.controller.js";

const router = Router();

// Guest-accessible proxied OpenStreetMap routes (cached in MongoDB in Phase 5)
router.get("/stops", getNearbyTransitStops);
router.get("/search", searchLocation);

export default router;
