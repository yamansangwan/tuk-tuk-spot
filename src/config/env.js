require("dotenv").config();
const { randomBytes } = require("node:crypto");

const port = Number(process.env.PORT || 5000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be an integer between 1 and 65535.");
}

const nodeEnv = process.env.NODE_ENV || "development";
const isProduction = nodeEnv === "production";

function getJwtSecret(name) {
  const configuredSecret = process.env[name];
  if (
    configuredSecret &&
    !configuredSecret.startsWith("replace_with_") &&
    configuredSecret.length >= 32
  ) {
    return configuredSecret;
  }
  if (isProduction) {
    throw new Error(`${name} must be configured with at least 32 characters in production.`);
  }
  return randomBytes(32).toString("hex");
}

function durationInMilliseconds(value, variableName) {
  const match = /^(\d+)(s|m|h|d)$/.exec(value);
  if (!match) {
    throw new Error(`${variableName} must use a duration such as 15m or 7d.`);
  }
  const unitMilliseconds = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };
  const duration = Number(match[1]) * unitMilliseconds[match[2]];
  if (!Number.isSafeInteger(duration) || duration <= 0) {
    throw new Error(`${variableName} must be a positive, safe duration.`);
  }
  return duration;
}

const jwtAccessSecret = getJwtSecret("JWT_ACCESS_SECRET");
const jwtRefreshSecret = getJwtSecret("JWT_REFRESH_SECRET");
if (jwtAccessSecret === jwtRefreshSecret) {
  throw new Error("JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be different.");
}
const jwtAccessExpiresIn = process.env.JWT_ACCESS_EXPIRES_IN || "15m";
const jwtRefreshExpiresIn = process.env.JWT_REFRESH_EXPIRES_IN || "7d";
const jwtAccessExpiresMs = durationInMilliseconds(
  jwtAccessExpiresIn,
  "JWT_ACCESS_EXPIRES_IN"
);
const jwtRefreshExpiresMs = durationInMilliseconds(
  jwtRefreshExpiresIn,
  "JWT_REFRESH_EXPIRES_IN"
);
const configuredOsmUserAgent = process.env.OSM_USER_AGENT || "";
const placeholderOsmUserAgent =
  /your-email@example\.com|your-project-url-or-contact-email/i.test(
    configuredOsmUserAgent
  );
if (isProduction && (!configuredOsmUserAgent || placeholderOsmUserAgent)) {
  throw new Error(
    "OSM_USER_AGENT must identify the deployed app with a real project URL or contact in production."
  );
}

const env = {
  port,
  nodeEnv,
  isProduction,
  clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
  jwtAccessSecret,
  jwtRefreshSecret,
  jwtAccessExpiresIn,
  jwtRefreshExpiresIn,
  jwtAccessExpiresMs,
  jwtRefreshExpiresMs,
  nominatimApiUrl:
    process.env.NOMINATIM_API_URL || "https://nominatim.openstreetmap.org",
  photonApiUrl: process.env.PHOTON_API_URL || "https://photon.komoot.io",
  osmUserAgent:
    !configuredOsmUserAgent || placeholderOsmUserAgent
      ? "TukTukSpot/1.0 (http://localhost:5173)"
      : configuredOsmUserAgent,
};

module.exports = {
  env,
};
