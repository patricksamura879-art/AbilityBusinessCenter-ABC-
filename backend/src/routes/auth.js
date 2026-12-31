import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import crypto from "node:crypto";
import multer from "multer";
import { pool } from "../db/pool.js";
import { env } from "../config/env.js";
import { authenticate } from "../middleware/auth.js";
import { createPersistentLoginLimiter, recordFailedLogin, clearFailedLogin } from "../middleware/rateLimit.js";
import { isValidSetupToken } from "../services/setupToken.js";
import { storeUploadedImage, removeStoredImage } from "../services/uploads.js";

const router = Router();
const loginSchema = z.union([
  z.object({ pin: z.string().regex(/^\d{4,8}$/), name: z.string().trim().min(1).optional() }),
  z.object({ username: z.string().trim().min(3).max(80), password: z.string().min(8).max(128) })
]);
const avatarUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: env.uploadMaxFileSize }, fileFilter: (_req, file, callback) => {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) return callback(new Error("Choose a JPG, PNG, or WebP photo."));
  callback(null, true);
} });
const loginRateLimiter = createPersistentLoginLimiter({
  pool,
  windowMs: env.loginRateLimitWindowMs,
  max: env.loginRateLimitMax,
  keyPrefix: "login"
});

router.get("/status", async (req, res, next) => {
  try {
    const result = await pool.query("SELECT EXISTS(SELECT 1 FROM users) AS has_users");
    res.set("Cache-Control", "no-store").json({ setupRequired: !result.rows[0].has_users, setupEnabled: Boolean(env.initialSetupToken) });
  } catch (error) { next(error); }
});

router.post("/setup", async (req, res, next) => {
  const setupSchema = z.object({
    name: z.string().trim().min(1).max(120),
    pin: z.string().regex(/^\d{6,8}$/)
  });
  let client;
  try {
    const input = setupSchema.parse(req.body);
    if (!isValidSetupToken(req.get("x-initial-setup-token"), env.initialSetupToken)) {
      return res.status(403).json({ error: "Initial setup is not enabled or the setup token is invalid." });
    }
    client = await pool.connect();
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(hashtext('ability_business_initial_admin'))");
    const existing = await client.query("SELECT EXISTS(SELECT 1 FROM users) AS has_users");
    if (existing.rows[0].has_users) {
      await client.query("ROLLBACK");
      return res.status(409).json({ error: "Initial setup has already been completed. Sign in instead." });
    }
    const pinHash = await bcrypt.hash(input.pin, 12);
    const result = await client.query(
      "INSERT INTO users(name,username,pin_hash,role,active) VALUES ($1,$2,$3,'admin',TRUE) RETURNING id,name,username,role,avatar_path AS \"avatarPath\"",
      [input.name, `user-${crypto.randomUUID().slice(0, 8)}`, pinHash]
    );
    await client.query("COMMIT");
    const user = result.rows[0];
    const token = jwt.sign(
      { sub: user.id, name: user.name, role: user.role },
      env.jwtSecret,
      { expiresIn: env.jwtExpiresIn, issuer: env.jwtIssuer, audience: env.jwtAudience, jwtid: crypto.randomUUID() }
    );
    res.status(201).set("Cache-Control", "no-store").json({ token, user });
  } catch (error) {
    if (client) await client.query("ROLLBACK").catch(() => {});
    if (error instanceof z.ZodError) return res.status(400).json({ error: "Use a name and a 6-8 digit administrator PIN." });
    next(error);
  } finally {
    client?.release();
  }
});

router.post("/login", loginRateLimiter, async (req, res, next) => {
  try {
    const input = loginSchema.parse(req.body);
    let user = null;
    if ("username" in input) {
      const result = await pool.query("SELECT id,name,username,password_hash,role,active,avatar_path AS \"avatarPath\" FROM users WHERE LOWER(username)=LOWER($1) AND active=TRUE", [input.username]);
      const candidate = result.rows[0];
      if (candidate?.password_hash && await bcrypt.compare(input.password, candidate.password_hash)) user = candidate;
    } else {
      const result = await pool.query("SELECT id,name,username,pin_hash,role,active,avatar_path AS \"avatarPath\" FROM users WHERE active = TRUE");
      const candidates = input.name ? result.rows.filter((row) => row.name.toLowerCase() === input.name.toLowerCase()) : result.rows;
      for (const candidate of candidates) if (await bcrypt.compare(input.pin, candidate.pin_hash)) { user = candidate; break; }
    }
    if (!user) {
      await recordFailedLogin({ pool, req, windowMs: env.loginRateLimitWindowMs, max: env.loginRateLimitMax, keyPrefix: "login" });
      return res.status(401).json({ error: "Invalid username/password or PIN." });
    }
    await clearFailedLogin({ pool, req, keyPrefix: "login" });
    const token = jwt.sign(
      { sub: user.id, name: user.name, role: user.role },
      env.jwtSecret,
      {
        expiresIn: env.jwtExpiresIn,
        issuer: env.jwtIssuer,
        audience: env.jwtAudience,
        jwtid: crypto.randomUUID()
      }
    );
    res.json({ token, user: { id: user.id, name: user.name, username: user.username, role: user.role, avatarPath: user.avatarPath, hasPassword: Boolean(user.password_hash) } });
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ error: "Invalid login data.", details: error.issues });
    next(error);
  }
});

router.get("/me", authenticate, async (req, res, next) => {
  try {
    const result = await pool.query("SELECT id,name,username,role,active,avatar_path AS \"avatarPath\",(password_hash IS NOT NULL) AS \"hasPassword\" FROM users WHERE id=$1", [req.user.sub]);
    if (!result.rows.length) return res.status(404).json({ error: "User not found." });
    res.json(result.rows[0]);
  } catch (error) { next(error); }
});

const profileSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  username: z.string().trim().min(3).max(80).regex(/^[A-Za-z0-9._-]+$/).optional(),
  password: z.string().min(8).max(128).optional(),
  pin: z.string().regex(/^\d{4,8}$/).optional(),
  currentCredential: z.string().min(1).max(128).optional()
}).refine((input) => input.name !== undefined || input.username !== undefined || input.password !== undefined || input.pin !== undefined, {
  message: "Profile details are required."
});

router.patch("/me", authenticate, async (req, res, next) => {
  try {
    const input = profileSchema.parse(req.body);
    const current = await pool.query("SELECT pin_hash,password_hash FROM users WHERE id=$1 AND active=TRUE", [req.user.sub]);
    if (!current.rows.length) return res.status(404).json({ error: "User not found." });
    if (input.username !== undefined || input.password !== undefined || input.pin !== undefined) {
      const valid = input.currentCredential && ((current.rows[0].password_hash && await bcrypt.compare(input.currentCredential, current.rows[0].password_hash)) || await bcrypt.compare(input.currentCredential, current.rows[0].pin_hash));
      if (!valid) return res.status(403).json({ error: "Enter your current password or PIN to change login credentials." });
    }
    const fields = [];
    const values = [];
    let index = 1;
    if (input.name !== undefined) {
      fields.push(`name=$${index++}`);
      values.push(input.name);
    }
    if (input.pin !== undefined) {
      fields.push(`pin_hash=$${index++}`);
      values.push(bcrypt.hashSync(input.pin, 12));
    }
    if (input.username !== undefined) { fields.push(`username=$${index++}`); values.push(input.username); }
    if (input.password !== undefined) { fields.push(`password_hash=$${index++}`); values.push(await bcrypt.hash(input.password, 12)); }
    fields.push("updated_at=NOW()");
    values.push(req.user.sub);
    const result = await pool.query(
      `UPDATE users SET ${fields.join(",")} WHERE id=$${index} AND active=TRUE RETURNING id,name,username,role,active,avatar_path AS \"avatarPath\",(password_hash IS NOT NULL) AS \"hasPassword\"`,
      values
    );
    if (!result.rows.length) return res.status(404).json({ error: "User not found." });
    res.json(result.rows[0]);
  } catch (error) {
    if (error.code === "23505") return res.status(409).json({ error: "That username is already in use." });
    if (error instanceof z.ZodError) return res.status(400).json({ error: "Invalid profile data.", details: error.issues });
    next(error);
  }
});

router.post("/me/avatar", authenticate, (req, res, next) => avatarUpload.single("avatar")(req, res, (error) => {
  if (error) return res.status(error instanceof multer.MulterError ? 413 : 400).json({ error: error.message });
  next();
}), async (req, res, next) => {
  let storedPath;
  let oldPhoto;
  try {
    if (!req.file) return res.status(400).json({ error: "Choose a profile photo first." });
    const bytes = req.file.buffer;
    const valid = (req.file.mimetype === "image/jpeg" && bytes[0] === 0xff && bytes[1] === 0xd8)
      || (req.file.mimetype === "image/png" && bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])))
      || (req.file.mimetype === "image/webp" && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP");
    if (!valid) return res.status(400).json({ error: "The selected file is not a valid JPG, PNG, or WebP image." });
    const existing = await pool.query("SELECT avatar_path FROM users WHERE id=$1 AND active=TRUE", [req.user.sub]);
    if (!existing.rows.length) return res.status(404).json({ error: "User not found." });
    oldPhoto = existing.rows[0].avatar_path;
    storedPath = await storeUploadedImage(req.file);
    const result = await pool.query("UPDATE users SET avatar_path=$1,updated_at=NOW() WHERE id=$2 AND active=TRUE RETURNING id,name,username,role,active,avatar_path AS \"avatarPath\",(password_hash IS NOT NULL) AS \"hasPassword\"", [storedPath, req.user.sub]);
    if (!result.rows.length) { await removeStoredImage(storedPath); return res.status(404).json({ error: "User not found." }); }
    if (oldPhoto && oldPhoto !== storedPath) await removeStoredImage(oldPhoto).catch(() => {});
    res.json(result.rows[0]);
  } catch (error) { if (storedPath) await removeStoredImage(storedPath).catch(() => {}); next(error); }
});

export default router;
