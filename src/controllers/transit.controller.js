import { sendNotImplemented } from "../utils/ApiResponse.js";

// Phase 5: Free OpenStreetMap backend proxies (cached in MongoDB with TTL)
// - Overpass API: nearby bus stops & transit hubs
// - Nominatim API: place / neighborhood search

export const getNearbyTransitStops = (_req, res) =>
  sendNotImplemented(res, "Nearby bus stops & transit proxy");

export const searchLocation = (_req, res) =>
  sendNotImplemented(res, "Area search (Nominatim proxy)");
