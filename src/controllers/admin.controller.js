import { sendNotImplemented } from "../utils/ApiResponse.js";

// Phase 4: Admin-only moderation routes (protected by protect + authorize("admin"))

export const listOpenReports = (_req, res) =>
  sendNotImplemented(res, "Admin reports queue");

export const resolveReport = (_req, res) =>
  sendNotImplemented(res, "Admin report resolution");

export const toggleBanUser = (_req, res) =>
  sendNotImplemented(res, "Admin user moderation");
