const express = require("express");
const {
  listOpenReports,
  listProposals,
  moderateSpot,
  listUsers,
  resolveReport,
  toggleBanUser,
} = require("../controllers/admin.controller");
const { protect, authorize } = require("../middlewares/auth");

const router = express.Router();

// Every admin route requires BOTH valid login AND role === "admin"
router.use(protect, authorize("admin"));

router.get("/spots", listProposals);
router.patch("/spots/:spotId", moderateSpot);
router.get("/users", listUsers);
router.get("/reports", listOpenReports);
router.patch("/reports/:reportId", resolveReport);
router.patch("/users/:userId/ban", toggleBanUser);

module.exports = router;
