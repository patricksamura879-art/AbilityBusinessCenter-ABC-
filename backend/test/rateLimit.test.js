import test from "node:test";
import assert from "node:assert/strict";
import { createRateLimiter } from "../src/middleware/rateLimit.js";

test("allows requests within limit and rejects excess requests", () => {
  const limiter = createRateLimiter({ windowMs: 60000, max: 1, keyPrefix: `test-${Date.now()}` });
  const first = { ip: "127.0.0.1" };
  const second = { ip: "127.0.0.1" };
  let calls = 0;
  const next = () => calls += 1;
  const response = {
    set() {},
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; }
  };

  limiter(first, response, next);
  limiter(second, response, next);
  assert.equal(calls, 1);
  assert.equal(response.statusCode, 429);
});
