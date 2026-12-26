const mongoose = require("mongoose");
const { env } = require("./env");

// Connect to MongoDB using Mongoose
async function connectDB() {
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

// Close MongoDB connection cleanly on shutdown
async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    console.log("[db] MongoDB connection closed.");
  }
}

// Return readable database state for /api/health
function getDBStatus() {
  const states = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting",
  };
  return states[mongoose.connection.readyState] || "unknown";
}

module.exports = {
  connectDB,
  disconnectDB,
  getDBStatus,
};
