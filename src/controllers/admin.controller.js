const mongoose = require("mongoose");
const Spot = require("../models/spot.model");
const User = require("../models/user.model");
const { ApiError } = require("../utils/ApiError");

async function listProposals(req, res) {
  const status = req.query.status || "pending";
  if (!["pending", "active", "rejected"].includes(status)) throw new ApiError(400, "Invalid proposal status.");
  const spots = await Spot.find({ status, isDemo: false }).sort({ createdAt: -1 }).limit(100).populate("createdBy", "name email isBanned").lean();
  return res.json({ success: true, data: spots });
}

async function moderateSpot(req, res) {
  if (!mongoose.isValidObjectId(req.params.spotId)) throw new ApiError(400, "Invalid spot ID.");
  const { status } = req.body || {};
  if (!["active", "rejected"].includes(status)) throw new ApiError(400, "Choose approve or reject.");
  const spot = await Spot.findOneAndUpdate({ _id: req.params.spotId, status: "pending", isDemo: false }, {
    $set: { status, moderatedBy: req.user.id, moderatedAt: new Date() },
  }, { new: true, runValidators: true });
  if (!spot) throw new ApiError(409, "This proposal is no longer pending or does not exist.");
  return res.json({ success: true, message: status === "active" ? "Spot approved and published." : "Spot rejected.", data: { id: spot.id, status: spot.status } });
}

async function listUsers(_req, res) {
  const users = await User.find({ role: "contributor" }).select("name email role isBanned").sort({ createdAt: -1 }).limit(100).lean();
  return res.json({ success: true, data: users });
}

// Phase 4: Admin-only moderation routes (protected by protect + authorize("admin"))

async function listOpenReports(_req, res) {
  try {
    return res.status(501).json({
      success: false,
      message: "Admin reports queue is planned for Phase 4.",
      data: null,
    });
  } catch (error) {
    console.error("[admin.listOpenReports] Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Internal server error.",
      data: null,
    });
  }
}

async function resolveReport(_req, res) {
  try {
    return res.status(501).json({
      success: false,
      message: "Admin report resolution is planned for Phase 4.",
      data: null,
    });
  } catch (error) {
    console.error("[admin.resolveReport] Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Internal server error.",
      data: null,
    });
  }
}

async function toggleBanUser(req, res) {
  if (!mongoose.isValidObjectId(req.params.userId)) throw new ApiError(400, "Invalid user ID.");
  if (typeof req.body?.isBanned !== "boolean") throw new ApiError(400, "Provide a ban or unban decision.");
  const user = await User.findOneAndUpdate({ _id: req.params.userId, role: "contributor" }, { $set: { isBanned: req.body.isBanned }, $inc: { tokenVersion: 1 } }, { new: true }).select("name email role isBanned");
  if (!user) throw new ApiError(404, "Contributor not found.");
  return res.json({ success: true, message: user.isBanned ? "Contributor banned." : "Contributor unbanned.", data: user });
}

module.exports = {
  listProposals,
  moderateSpot,
  listUsers,
  listOpenReports,
  resolveReport,
  toggleBanUser,
};
