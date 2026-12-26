const { env } = require("../config/env");
const { ApiError } = require("../utils/ApiError");

// Catches any URL that does not match a defined route
function notFoundHandler(req, _res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

// Centralized safety-net error handler.
// Hides stack traces in production and for expected errors (like 400/404/501).
function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal server error.";
  let details = err.details || null;

  if (message === "Blocked by CORS policy") {
    statusCode = 403;
  }

  if (err.type === "entity.parse.failed") {
    statusCode = 400;
    message = "Invalid JSON payload.";
  }

  if (err.type === "entity.too.large") {
    statusCode = 413;
    message = "Request payload is too large.";
  }

  if (statusCode === 500 && env.isProduction) {
    message = "Something went wrong. Please try again later.";
    details = null;
  }

  const payload = {
    success: false,
    message: message,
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

module.exports = {
  notFoundHandler,
  errorHandler,
};
