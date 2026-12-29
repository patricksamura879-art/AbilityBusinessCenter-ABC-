import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import crypto from "node:crypto";
import { pool } from "../db/pool.js";
import { env } from "../config/env.js";
import { authenticate } from "../middleware/auth.js";
import { createPersistentLoginLimiter, recordFailedLogin, clearFailedLogin } from "../middleware/rateLimit.js";

const router = Router();
const loginSchema = z.object({ pin: z.string().regex(/^\d{4,8}$/), name: z.string().trim().min(1).optional() });
const loginRateLimiter = createPersistentLoginLimiter({
  pool,
  windowMs: env.loginRateLimitWindowMs,
  max: env.loginRateLimitMax,
  keyPrefix: "login"
});

router.post("/login", loginRateLimiter, async (req, res, next) => {
  try {
    const input = loginSchema.parse(req.body);
    const result = await pool.query(
      "SELECT id,name,pin_hash,role,active FROM users WHERE active = TRUE",
    );
    const candidates = input.name
      ? result.rows.filter((row) => row.name.toLowerCase() === input.name.toLowerCase())
      : result.rows;
    let user = null;
    for (const candidate of candidates) {
      if (await bcrypt.compare(input.pin, candidate.pin_hash)) {
        user = candidate;
        break;
      }
    }
    if (!user) {
      await recordFailedLogin({ pool, req, windowMs: env.loginRateLimitWindowMs, max: env.loginRateLimitMax, keyPrefix: "login" });
      return res.status(401).json({ error: "Invalid PIN." });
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
    res.json({ token, user: { id: user.id, name: user.name, role: user.role } });
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ error: "Invalid login data.", details: error.issues });
    next(error);
  }
});

router.get("/me", authenticate, async (req, res, next) => {
  try {
    const result = await pool.query("SELECT id,name,role,active FROM users WHERE id=$1", [req.user.sub]);
    if (!result.rows.length) return res.status(404).json({ error: "User not found." });
    res.json(result.rows[0]);
  } catch (error) { next(error); }
});

const profileSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  pin: z.string().regex(/^\d{4,8}$/).optional()
}).refine((input) => input.name !== undefined || input.pin !== undefined, {
  message: "Name or PIN is required."
});

router.patch("/me", authenticate, async (req, res, next) => {
  try {
    const input = profileSchema.parse(req.body);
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
    fields.push("updated_at=NOW()");
    values.push(req.user.sub);
    const result = await pool.query(
      `UPDATE users SET ${fields.join(",")} WHERE id=$${index} AND active=TRUE RETURNING id,name,role,active`,
      values
    );
    if (!result.rows.length) return res.status(404).json({ error: "User not found." });
    res.json(result.rows[0]);
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ error: "Invalid profile data.", details: error.issues });
    next(error);
  }
});

export default router;
