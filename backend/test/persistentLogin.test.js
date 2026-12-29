import test from "node:test";
import assert from "node:assert/strict";
import { createPersistentLoginLimiter, recordFailedLogin, clearFailedLogin } from "../src/middleware/rateLimit.js";

function createPool(rows) {
  const client = {
    async query(sql, values) {
      if (sql.includes("SELECT attempts,locked_until")) return { rows: rows.length ? [rows[0]] : [] };
      if (sql.includes("SELECT attempts,last_attempt_at")) return { rows: rows.length ? [rows[0]] : [] };
      if (sql.includes("INSERT INTO failed_login_attempts")) {
        rows[0] = { attempts: values?.[1] || 1, last_attempt_at: new Date().toISOString(), locked_until: values?.[2] || null };
        return { rows: [] };
      }
      if (sql.includes("DELETE FROM failed_login_attempts")) {
        rows.length = 0;
        return { rows: [] };
      }
      return { rows: [] };
    },
    release() {}
  };
  return { connect: async () => client, query: async (sql, values) => client.query(sql, values) };
}

test("persistent login limiter rejects a locked IP", async () => {
  const pool = createPool([{ attempts: 10, locked_until: new Date(Date.now() + 60000).toISOString() }]);
  const limiter = createPersistentLoginLimiter({ pool, windowMs: 60000, max: 10 });
  let statusCode;
  const response = {
    set() {},
    status(code) { statusCode = code; return this; },
    json() { return this; }
  };
  await limiter({ ip: "127.0.0.1" }, response, () => {});
  assert.equal(statusCode, 429);
});

test("failed-login recording and clearing updates persistent state", async () => {
  const rows = [];
  const pool = createPool(rows);
  const req = { ip: "127.0.0.1" };
  await recordFailedLogin({ pool, req, windowMs: 60000, max: 10 });
  assert.equal(rows.length, 1);
  await clearFailedLogin({ pool, req });
  assert.equal(rows.length, 0);
});
