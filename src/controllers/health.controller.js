import { getDBStatus } from "../config/db.js";
import env from "../config/env.js";
import { sendSuccess } from "../utils/ApiResponse.js";

export function getHealth(_req, res) {
  return sendSuccess(res, {
    message: "Tuk Tuk Spot API is running.",
    data: {
      status: "ok",
      environment: env.nodeEnv,
      database: getDBStatus(),
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    },
  });
}
