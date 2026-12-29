import dotenv from "dotenv";
import path from "node:path";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });

const nodeEnv = process.env.NODE_ENV || "development";
const rawCorsOrigins = process.env.CORS_ORIGINS || process.env.CORS_ORIGIN || "";
const corsOrigins = rawCorsOrigins.split(",").map((origin) => origin.trim()).filter(Boolean);
const databaseUrl = process.env.DATABASE_URL;
const jwtSecret = process.env.JWT_SECRET;
const jwtIssuer = process.env.JWT_ISSUER || "ability-business-center";
const jwtAudience = process.env.JWT_AUDIENCE || "ability-business-center";
const uploadDir = path.resolve(process.env.UPLOAD_DIR || path.resolve(process.cwd(), "uploads"));

export const env = {
  port: Number(process.env.PORT || 3000),
  nodeEnv,
  databaseUrl,
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "8h",
  jwtIssuer,
  jwtAudience,
  corsOrigins: corsOrigins.length ? corsOrigins : ["http://localhost:3000"],
  uploadDir,
  trustedProxyHops: Number(process.env.TRUST_PROXY_HOPS || 1),
  databaseSsl: process.env.DATABASE_SSL === "require",
  databasePoolMax: Number(process.env.DATABASE_POOL_MAX || 10),
  databasePoolIdleTimeoutMs: Number(process.env.DATABASE_POOL_IDLE_TIMEOUT_MS || 30000),
  databaseConnectionTimeoutMs: Number(process.env.DATABASE_CONNECTION_TIMEOUT_MS || 5000),
  loginRateLimitMax: Number(process.env.LOGIN_RATE_LIMIT_MAX || 10),
  loginRateLimitWindowMs: Number(process.env.LOGIN_RATE_LIMIT_WINDOW_MS || 15 * 60 * 1000),
  allowDestructiveReset: process.env.ALLOW_DESTRUCTIVE_RESET === "true"
};

if (!env.databaseUrl) throw new Error("DATABASE_URL is required.");
if (!env.jwtSecret || env.jwtSecret.length < 32) throw new Error("JWT_SECRET must be at least 32 characters.");
if (env.nodeEnv === "production") {
  if (env.databaseUrl.includes("change-me") || env.databaseUrl.includes("replace-me")) {
    throw new Error("A production DATABASE_URL is required.");
  }
  if (env.jwtSecret === "replace-with-a-long-random-secret") throw new Error("A production JWT_SECRET is required.");
  if (env.corsOrigins.some((origin) => origin.includes("localhost") || origin.includes("127.0.0.1"))) {
    throw new Error("Production CORS_ORIGINS cannot contain localhost.");
  }
}
if (!Number.isInteger(env.port) || env.port < 1 || env.port > 65535) throw new Error("PORT must be a valid TCP port.");
if (env.databasePoolMax < 1) throw new Error("DATABASE_POOL_MAX must be positive.");
if (env.databaseConnectionTimeoutMs < 1) throw new Error("DATABASE_CONNECTION_TIMEOUT_MS must be positive.");
