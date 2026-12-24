import dotenv from "dotenv";

// Loads variables from backend/.env into process.env (if the file exists)
dotenv.config();

const NODE_ENV = process.env.NODE_ENV || "development";
const isProduction = NODE_ENV === "production";

const env = {
  nodeEnv: NODE_ENV,
  isProduction,
  port: Number(process.env.PORT) || 5000,
  clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
  mongoUri: process.env.MONGO_URI || "",
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || "",
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || "",
  jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || "15m",
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "7d",
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || "",
    apiKey: process.env.CLOUDINARY_API_KEY || "",
    apiSecret: process.env.CLOUDINARY_API_SECRET || "",
  },
  osm: {
    userAgent:
      process.env.OSM_USER_AGENT || "TukTukSpotApp/1.0 (dev-placeholder)",
    overpassUrl:
      process.env.OVERPASS_API_URL ||
      "https://overpass-api.de/api/interpreter",
    nominatimUrl:
      process.env.NOMINATIM_API_URL || "https://nominatim.openstreetmap.org",
  },
};

/**
 * Validates required environment variables on startup.
 * - In production: fails fast so a misconfigured server never runs half-broken.
 * - In development: prints clear warnings so Phase 1 skeleton runs before .env is filled.
 */
export function validateEnv() {
  const requiredInProd = ["MONGO_URI", "JWT_ACCESS_SECRET", "JWT_REFRESH_SECRET"];
  const missing = requiredInProd.filter((key) => !process.env[key]);

  if (missing.length === 0) return;

  if (isProduction) {
    throw new Error(
      `Missing required production environment variables: ${missing.join(", ")}`
    );
  }

  console.warn(
    `[env] Warning: missing ${missing.join(", ")}. ` +
      "Copy backend/.env.example to backend/.env before Phase 2."
  );
}

export default env;
