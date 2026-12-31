import crypto from "node:crypto";

export function isValidSetupToken(suppliedToken, expectedToken) {
  const supplied = Buffer.from(String(suppliedToken || ""));
  const expected = Buffer.from(String(expectedToken || ""));
  return expected.length > 0 && supplied.length === expected.length && crypto.timingSafeEqual(supplied, expected);
}
