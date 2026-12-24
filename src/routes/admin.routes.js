import { Router } from "express";
import {
  listOpenReports,
  resolveReport,
  toggleBanUser,
} from "../controllers/admin.controller.js";
import { protect, authorize } from "../middlewares/auth.js";

const router = Router();

// Every admin route requires BOTH valid login AND role === "admin"
router.use(protect, authorize("admin"));

router.get("/reports", listOpenReports);
router.patch("/reports/:reportId", resolveReport);
router.patch("/users/:userId/ban", toggleBanUser);

export default router;
