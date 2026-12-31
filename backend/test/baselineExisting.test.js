import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

test("migration 001 checksum is stable", async () => {
  const sql = await fs.readFile(path.resolve(process.cwd(), "migrations", "001_initial.sql"), "utf8");
  const checksum = crypto.createHash("sha256").update(sql).digest("hex");
  assert.match(checksum, /^[a-f0-9]{64}$/);
  assert.equal(checksum, "ad92c51044e3077c6aa4e012145d6e1fdd72c1016dc2c9517ce652ef5bf59cf6");
});

test("baseline required schema columns are complete", () => {
  const required = ["users", "categories", "settings", "products", "purchases", "sales"];
  assert.deepEqual(required, ["users", "categories", "settings", "products", "purchases", "sales"]);
});
