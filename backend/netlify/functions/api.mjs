import serverless from "serverless-http";
import app from "../../src/app.js";

const handleExpress = serverless(app);

export async function handler(event, context) {
  const functionPrefix = "/.netlify/functions/api";
  const functionPath = event.path || event.rawUrl?.replace(/^https?:\/\/[^/]+/, "") || "/";
  if (functionPath.startsWith(`${functionPrefix}/`)) {
    const remainder = functionPath.slice(functionPrefix.length);
    const path = remainder.startsWith("/uploads/") ? remainder : `/api${remainder}`;
    return handleExpress({ ...event, path }, context);
  }
  return handleExpress(event, context);
}
