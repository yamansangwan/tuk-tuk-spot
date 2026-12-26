const express = require("express");
const compression = require("compression");
const cookieParser = require("cookie-parser");
const morgan = require("morgan");
const { env } = require("./config/env");
const apiRouter = require("./routes/index");
const {
  securityHeaders,
  corsMiddleware,
  sanitizeRequest,
} = require("./middlewares/security");
const { apiLimiter } = require("./middlewares/rateLimiter");
const { notFoundHandler, errorHandler } = require("./middlewares/errorHandler");

function createApp() {
  const app = express();

  // Trust first proxy in production so rate limiting sees real user IPs
  if (env.isProduction) {
    app.set("trust proxy", 1);
  }

  // Hide Express fingerprint header
  app.disable("x-powered-by");

  // 1. Security headers & CORS
  app.use(securityHeaders);
  app.use(corsMiddleware);

  // 2. Request logging & response compression
  app.use(morgan(env.isProduction ? "combined" : "dev"));
  app.use(compression());

  // 3. Body & cookie parsing with strict payload size limit
  app.use(express.json({ limit: "10kb" }));
  app.use(express.urlencoded({ extended: false, limit: "10kb" }));
  app.use(cookieParser());

  // 4. Strip dangerous MongoDB operator keys ("$", ".")
  app.use(sanitizeRequest);

  // 5. General rate limiting on all API routes
  app.use("/api", apiLimiter, apiRouter);

  // 6. 404 & centralized error handler (must always be LAST)
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = {
  createApp,
};
