const mongoose = require("mongoose");
const dns = require("node:dns");

// Use process.env directly — no env.js import needed
const mongoUri = process.env.MONGO_URI || "mongodb://localhost:27017/tuktukspot";
const mongoDnsFallbackServers = (
  process.env.MONGODB_DNS_SERVERS || "1.1.1.1,8.8.8.8"
)
  .split(",")
  .map((server) => server.trim())
  .filter(Boolean);

async function connectToMongo() {
  await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 5000,
  });
  console.log(`[db] Connected to MongoDB: ${mongoose.connection.host}`);
  return true;
}

function isSrvDnsRefusal(error) {
  return (
    error.code === "ECONNREFUSED" &&
    (error.syscall === "querySrv" ||
      error.message.startsWith("querySrv ECONNREFUSED"))
  );
}

async function connectDB() {
  try {
    return await connectToMongo();
  } catch (error) {
    if (!isSrvDnsRefusal(error)) {
      console.error("[db] MongoDB connection failed:", error.message);
      return false;
    }

    console.warn(
      "[db] System DNS refused the MongoDB SRV lookup; retrying with configured fallback DNS."
    );

    try {
      dns.setServers(mongoDnsFallbackServers);
      return await connectToMongo();
    } catch (fallbackError) {
      console.error(
        "[db] MongoDB connection failed after DNS fallback:",
        fallbackError.message
      );
      return false;
    }
  }
}

async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    console.log("[db] MongoDB connection closed.");
  }
}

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
