import app from "./app.js";
import { env } from "./config/env.js";
import { pool } from "./db/pool.js";

const server = app.listen(env.port, env.host, () => console.log(`Ability Business Center API listening on ${env.host}:${env.port}`));

let shuttingDown = false;
async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`${signal} received. Closing API server.`);
  server.close(async (error) => {
    if (error) console.error("HTTP server shutdown failed.", error);
    try {
      await pool.end();
      console.log("Database pool closed.");
      process.exit(error ? 1 : 0);
    } catch (poolError) {
      console.error("Database pool shutdown failed.", poolError);
      process.exit(1);
    }
  });
  setTimeout(() => {
    console.error("Shutdown timed out.");
    process.exit(1);
  }, 10000).unref();
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
