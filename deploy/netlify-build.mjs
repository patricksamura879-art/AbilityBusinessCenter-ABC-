import fs from "node:fs/promises";
import path from "node:path";

const configuredApi = process.env.API_BASE_URL?.trim() || "";
let apiOrigin = "";

if (configuredApi) {
  let parsed;
  try {
    parsed = new URL(configuredApi);
  } catch {
    throw new Error("API_BASE_URL must be a valid HTTPS origin.");
  }
  if (parsed.protocol !== "https:" || parsed.username || parsed.password ||
      parsed.pathname !== "/" || parsed.search || parsed.hash) {
    throw new Error("API_BASE_URL must be an HTTPS origin without credentials, path, query, or fragment.");
  }
  apiOrigin = parsed.origin;
}

const output = `window.__ABILITY_CONFIG__ = Object.freeze({\n  API_BASE_URL: ${JSON.stringify(apiOrigin)}\n});\n`;
await fs.writeFile(path.resolve("frontend/runtime-config.js"), output, "utf8");
