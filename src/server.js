const http = require("node:http");
const { createApp } = require("./app");
const { env } = require("./config/env");
const { connectDB, disconnectDB } = require("./config/db");
const Spot = require("./models/spot.model");

// Catch unexpected synchronous bugs so the process never stays unstable
process.on("uncaughtException", (err) => {
  console.error("[fatal] Uncaught exception:", err);
  process.exit(1);
});

async function startServer() {
  const connected = await connectDB();
  if (connected) await Spot.createIndexes();

  const server = http.createServer(createApp());

  server.listen(env.port, () => {
    console.log(
      `[server] Tuk Tuk Spot API listening on http://localhost:${env.port} (${env.nodeEnv})`
    );
  });

  // Graceful shutdown
  const shutdown = async (signal) => {
    console.log(`[server] Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));

  process.on("unhandledRejection", (reason) => {
    console.error("[fatal] Unhandled promise rejection:", reason);
    shutdown("unhandledRejection");
  });
}

startServer().catch((err) => {
  console.error("[fatal] Failed to start server:", err);
  process.exit(1);
});
