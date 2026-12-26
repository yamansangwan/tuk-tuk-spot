const { getDBStatus } = require("../config/db");
const { env } = require("../config/env");

// GET /api/health
function getHealth(_req, res) {
  try {
    return res.status(200).json({
      success: true,
      message: "Tuk Tuk Spot API is running.",
      data: {
        status: "ok",
        environment: env.nodeEnv,
        database: getDBStatus(),
        uptimeSeconds: Math.floor(process.uptime()),
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error("[health] Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Health check failed.",
      data: null,
    });
  }
}

module.exports = {
  getHealth,
};
