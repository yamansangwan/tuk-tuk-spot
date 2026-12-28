require("dotenv").config();

const port = Number(process.env.PORT || 5000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be an integer between 1 and 65535.");
}

const nodeEnv = process.env.NODE_ENV || "development";

const env = {
  port,
  nodeEnv,
  isProduction: nodeEnv === "production",
  clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
};

module.exports = {
  env,
};
