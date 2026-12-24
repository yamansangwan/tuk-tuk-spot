import express from "express";
import compression from "compression";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import env from "./config/env.js";
import apiRouter from "./routes/index.js";
import {
  securityHeaders,
  corsMiddleware,
  sanitizeRequest,
} from "./middlewares/security.js";
import { apiLimiter } from "./middlewares/rateLimiter.js";
import { notFoundHandler, errorHandler } from "./middlewares/errorHandler.js";

export function createApp() {
  const app = express();

  // Behind Render/Railway/Nginx proxies, trust first proxy so rate-limit
  // reads the real commuter IP instead of the proxy's IP.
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

export default createApp;
