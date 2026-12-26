const http = require("node:http");
const { env, validateEnv } = require("./config/env");
const { connectDB, disconnectDB } = require("./config/db");
const { createApp } = require("./app");

// Catch unexpected synchronous bugs so the process never stays unstable
process.on("uncaughtException", (err) => {
  console.error("[fatal] Uncaught exception:", err);
  process.exit(1);
});

async function startServer() {
  validateEnv();
  await connectDB();

  const app = createApp();
  const server = http.createServer(app);

  server.listen(env.port, () => {
    console.log(
      `[server] Tuk Tuk Spot API listening on http://localhost:${env.port} (${env.nodeEnv})`
    );
  });

  // Graceful shutdown: finish active requests and close MongoDB cleanly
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
