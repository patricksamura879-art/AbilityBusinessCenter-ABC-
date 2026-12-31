import test from "node:test";
import assert from "node:assert/strict";
import { isValidSetupToken } from "../src/services/setupToken.js";

test("accepts the configured initial setup token", () => {
  assert.equal(isValidSetupToken("a-long-random-token", "a-long-random-token"), true);
});

test("rejects missing, disabled, and incorrect initial setup tokens", () => {
  assert.equal(isValidSetupToken("", "a-long-random-token"), false);
  assert.equal(isValidSetupToken("wrong", "a-long-random-token"), false);
  assert.equal(isValidSetupToken("anything", ""), false);
});
