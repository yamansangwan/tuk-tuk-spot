import mongoose from "mongoose";
import env from "./env.js";

/**
 * Connects to MongoDB via Mongoose.
 * Uses a short selection timeout so startup errors show up quickly instead of hanging.
 */
export async function connectDB() {
  if (!env.mongoUri) {
    console.warn(
      "[db] MONGO_URI not set — skipping database connection for Phase 1 skeleton."
    );
    return false;
  }

  try {
    await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`[db] Connected to MongoDB: ${mongoose.connection.host}`);
    return true;
  } catch (error) {
    console.error("[db] MongoDB connection failed:", error.message);
    if (env.isProduction) {
      throw error;
    }
    return false;
  }
}

/**
 * Cleanly closes MongoDB connection during graceful shutdown.
 */
export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    console.log("[db] MongoDB connection closed.");
  }
}

/**
 * Human-readable DB state for /api/health.
 */
export function getDBStatus() {
  const states = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting",
  };
  return states[mongoose.connection.readyState] || "unknown";
}
