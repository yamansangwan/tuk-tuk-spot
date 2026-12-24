import helmet from "helmet";
import cors from "cors";
import env from "../config/env.js";

/**
 * Recursively removes keys starting with "$" or containing "." to prevent
 * MongoDB / NoSQL operator injection (e.g. { email: { "$ne": "" } }).
 */
function stripDangerousKeys(value) {
  if (Array.isArray(value)) {
    return value.map(stripDangerousKeys);
  }
  if (value && typeof value === "object") {
    const clean = {};
    for (const [key, val] of Object.entries(value)) {
      if (key.startsWith("$") || key.includes(".")) {
        continue;
      }
      clean[key] = stripDangerousKeys(val);
    }
    return clean;
  }
  return value;
}

/**
 * Express 5-safe NoSQL sanitizer.
 * Note: req.query is read-only (getter) in Express 5, so we sanitize its nested
 * objects in place instead of reassigning req.query directly.
 */
function sanitizeInPlace(target) {
  if (!target || typeof target !== "object") return;
  for (const key of Object.keys(target)) {
    if (key.startsWith("$") || key.includes(".")) {
      delete target[key];
      continue;
    }
    const val = target[key];
    if (val && typeof val === "object") {
      sanitizeInPlace(val);
    }
  }
}

export function sanitizeRequest(req, _res, next) {
  if (req.body && typeof req.body === "object") {
    req.body = stripDangerousKeys(req.body);
  }
  if (req.params && typeof req.params === "object") {
    sanitizeInPlace(req.params);
  }
  if (req.query && typeof req.query === "object") {
    sanitizeInPlace(req.query);
  }
  next();
}

export const securityHeaders = helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
});

export const corsMiddleware = cors({
  origin(origin, callback) {
    // Allow requests with no Origin header (curl, Postman, health checks)
    if (!origin) return callback(null, true);
    if (origin === env.clientUrl) return callback(null, true);
    return callback(new Error("Blocked by CORS policy"));
  },
  credentials: true, // Required so HttpOnly JWT cookies work across frontend/backend
});
