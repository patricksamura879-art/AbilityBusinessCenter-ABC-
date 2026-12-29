import test from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { authenticate } from "../src/middleware/auth.js";
import { env } from "../src/config/env.js";

test("auth middleware accepts a correctly issued JWT", () => {
  const token = jwt.sign(
    { sub: "test-user", role: "admin" },
    env.jwtSecret,
    { issuer: env.jwtIssuer, audience: env.jwtAudience, expiresIn: "1m" }
  );
  const request = { headers: { authorization: `Bearer ${token}` } };
  let user;
  authenticate(request, {}, () => { user = request.user; });
  assert.equal(user.sub, "test-user");
});

test("auth middleware rejects an invalid JWT", () => {
  let statusCode;
  const response = {
    status(code) { statusCode = code; return this; },
    json() { return this; }
  };
  authenticate({ headers: { authorization: "Bearer invalid" } }, response, () => {});
  assert.equal(statusCode, 401);
});
