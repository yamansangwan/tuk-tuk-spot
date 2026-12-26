const helmet = require("helmet");
const cors = require("cors");
const { env } = require("../config/env");

// Recursively remove keys starting with "$" or containing "."
// to stop MongoDB / NoSQL injection (e.g. { email: { "$ne": "" } }).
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

// Express 5-safe in-place sanitizer for req.params and req.query
function sanitizeInPlace(target) {
  if (!target || typeof target !== "object") {
    return;
  }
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

function sanitizeRequest(req, _res, next) {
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

const securityHeaders = helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
});

const corsMiddleware = cors({
  origin: function (origin, callback) {
    // Allow requests without Origin header (curl, Postman, server health checks)
    if (!origin) {
      return callback(null, true);
    }
    if (origin === env.clientUrl) {
      return callback(null, true);
    }
    return callback(new Error("Blocked by CORS policy"));
  },
  credentials: true,
});

module.exports = {
  sanitizeRequest,
  securityHeaders,
  corsMiddleware,
};
