import express from "express";
import helmet from "helmet";
import cors from "cors";
import path from "node:path";
import authRoutes from "./routes/auth.js";
import productRoutes from "./routes/products.js";
import transactionRoutes from "./routes/transactions.js";
import reportRoutes from "./routes/reports.js";
import { authenticate, authorize } from "./middleware/auth.js";
import { pool } from "./db/pool.js";
import { env } from "./config/env.js";
import { sendStoredImage } from "./services/uploads.js";
import { notFound, errorHandler } from "./middleware/error.js";

const app = express();
const backendDirectory = process.cwd();

app.disable("x-powered-by");
app.set("trust proxy", env.trustedProxyHops);
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use((req, res, next) => cors({
  origin(origin, callback) {
    const netlifyOrigins = [process.env.URL, process.env.DEPLOY_PRIME_URL].filter(Boolean).map((value) => value.replace(/\/$/, ""));
    const requestOrigin = `${req.protocol}://${req.get("host")}`;
    if (!origin || origin === requestOrigin || netlifyOrigins.includes(origin) || env.corsOrigins.includes(origin)) return callback(null, true);
    const error = new Error("Origin is not allowed.");
    error.status = 403;
    callback(error);
  }
})(req, res, next));
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", async (req, res, next) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", database: "ok" });
  } catch (error) {
    res.status(503).json({ status: "degraded", database: "unavailable" });
  }
});
app.get("/api/ready", async (req, res, next) => {
  try {
    await pool.query("SELECT 1");
    res.json({ ready: true });
  } catch {
    res.status(503).json({ ready: false });
  }
});
app.get("/api/settings", authenticate, async (req, res, next) => {
  try {
    const result = await pool.query("SELECT key,value FROM settings");
    res.json(Object.fromEntries(result.rows.map((row) => [row.key, row.value])));
  } catch (error) { next(error); }
});
app.put("/api/settings", authenticate, authorize("admin"), async (req, res, next) => {
  const allowed = ["businessName", "currency"];
  try {
    for (const key of allowed) {
      if (typeof req.body[key] === "string") {
        await pool.query("INSERT INTO settings(key,value) VALUES ($1,$2) ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value", [key, req.body[key].trim()]);
      }
    }
    const result = await pool.query("SELECT key,value FROM settings");
    res.json(Object.fromEntries(result.rows.map((row) => [row.key, row.value])));
  } catch (error) { next(error); }
});
app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api", transactionRoutes);
app.use("/api/reports", reportRoutes);

app.delete("/api/reset", authenticate, authorize("admin"), async (req, res, next) => {
  if (!env.allowDestructiveReset) return res.status(403).json({ error: "Database reset is disabled in this environment." });
  try {
    await pool.query("DELETE FROM sales; DELETE FROM purchases; DELETE FROM products; DELETE FROM categories;");
    res.status(204).end();
  } catch (error) { next(error); }
});

app.get("/uploads/:filename", sendStoredImage);
app.use(express.static(path.resolve(backendDirectory, "../frontend")));
app.use((req, res, next) => {
  if (req.path.startsWith("/api") || req.path.startsWith("/uploads")) return next();
  res.sendFile(path.resolve(backendDirectory, "../frontend/index.html"));
});

app.use(notFound);
app.use(errorHandler);

export default app;
