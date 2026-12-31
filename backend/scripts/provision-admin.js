import bcrypt from "bcryptjs";
import pg from "pg";
import dotenv from "dotenv";
import path from "node:path";
import crypto from "node:crypto";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });

const { DATABASE_URL, ADMIN_NAME, ADMIN_PIN, CONFIRM_ADMIN_PROVISION } = process.env;
if (CONFIRM_ADMIN_PROVISION !== "YES") throw new Error("Set CONFIRM_ADMIN_PROVISION=YES to provision an administrator.");
if (!DATABASE_URL) throw new Error("DATABASE_URL is required.");
if (!ADMIN_NAME?.trim()) throw new Error("ADMIN_NAME is required.");
if (!/^\d{4,8}$/.test(ADMIN_PIN || "")) throw new Error("ADMIN_PIN must contain 4-8 digits.");

const pool = new pg.Pool({ connectionString: DATABASE_URL });
try {
  const existing = await pool.query("SELECT id,role,active FROM users WHERE name=$1 LIMIT 1", [ADMIN_NAME.trim()]);
  if (existing.rows.length) {
    throw new Error("An existing user has that name. Use a database-approved administrator update procedure.");
  }
  const pinHash = await bcrypt.hash(ADMIN_PIN, 12);
  const result = await pool.query(
    "INSERT INTO users(name,username,pin_hash,role,active) VALUES ($1,$2,$3,'admin',TRUE) RETURNING id,name,username,role,active",
    [ADMIN_NAME.trim(), `user-${crypto.randomUUID().slice(0, 8)}`, pinHash]
  );
  console.log(`Administrator provisioned: ${result.rows[0].name}`);
} finally {
  await pool.end();
}
