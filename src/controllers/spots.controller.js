import { sendNotImplemented } from "../utils/ApiResponse.js";

// Phase 3: Auto/Tuk-Tuk Spots CRUD, 2dsphere geo search, and "Confirm Active"
// Phase 4: Cloudinary photo upload integration

export const listNearbySpots = (_req, res) =>
  sendNotImplemented(res, "Nearby spots geo-search");

export const getSpotById = (_req, res) =>
  sendNotImplemented(res, "Spot details");

export const createSpot = (_req, res) =>
  sendNotImplemented(res, "Create auto spot");

export const updateSpot = (_req, res) =>
  sendNotImplemented(res, "Update auto spot");

export const deleteSpot = (_req, res) =>
  sendNotImplemented(res, "Delete auto spot");

export const confirmSpotActive = (_req, res) =>
  sendNotImplemented(res, "Confirm spot active");
