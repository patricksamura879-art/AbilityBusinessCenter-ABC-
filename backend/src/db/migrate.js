import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { pool } from "./pool.js";

async function migrate() {
  const migrationsDirectory = path.resolve(process.cwd(), "migrations");
  const files = (await fs.readdir(migrationsDirectory))
    .filter((file) => /^\d+.*\.sql$/.test(file))
    .sort();

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(hashtext('ability_business_migrations'))");
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version VARCHAR(255) PRIMARY KEY,
        checksum VARCHAR(64) NOT NULL DEFAULT '',
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await client.query("ALTER TABLE schema_migrations ADD COLUMN IF NOT EXISTS checksum VARCHAR(64)");
    const applied = await client.query("SELECT version,checksum FROM schema_migrations");
    const appliedVersions = new Map(applied.rows.map((row) => [row.version, row.checksum]));

    for (const file of files) {
      const sql = await fs.readFile(path.join(migrationsDirectory, file), "utf8");
      const checksum = crypto.createHash("sha256").update(sql).digest("hex");
      if (appliedVersions.has(file)) {
        const appliedChecksum = appliedVersions.get(file);
        if (!appliedChecksum) throw new Error(`Migration ${file} has no stored checksum. Review it before continuing.`);
        if (appliedChecksum !== checksum) throw new Error(`Migration checksum mismatch for ${file}.`);
        continue;
      }
      await client.query(sql);
      await client.query("INSERT INTO schema_migrations(version,checksum) VALUES ($1,$2)", [file, checksum]);
      console.log(`Applied migration ${file}`);
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

try {
  await migrate();
  console.log("Database migrations complete.");
} finally {
  await pool.end();
}
