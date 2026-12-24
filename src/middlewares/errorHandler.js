import env from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";

/**
 * Catches any route that didn't match an existing API endpoint.
 */
export function notFoundHandler(req, _res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

/**
 * Centralized error handler.
 * Always returns clean JSON and hides internal stack traces in production.
 */
export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal server error.";
  let details = err.details || null;

  // Map common CORS error cleanly
  if (message === "Blocked by CORS policy") {
    statusCode = 403;
  }

  // Handle malformed JSON body cleanly
  if (err.type === "entity.parse.failed") {
    statusCode = 400;
    message = "Invalid JSON payload.";
  }

  // Handle oversized request body
  if (err.type === "entity.too.large") {
    statusCode = 413;
    message = "Request payload is too large.";
  }

  // Hide unexpected internal errors in production
  if (statusCode === 500 && env.isProduction) {
    message = "Something went wrong. Please try again later.";
    details = null;
  }

  const payload = {
    success: false,
    message,
    data: null,
  };

  if (details) {
    payload.details = details;
  }

  const isUnexpectedError = !err.isOperational && statusCode >= 500;

  if (!env.isProduction && err.stack && isUnexpectedError) {
    payload.stack = err.stack;
  }

  if (isUnexpectedError) {
    console.error("[error]", err);
  }

  return res.status(statusCode).json(payload);
}
