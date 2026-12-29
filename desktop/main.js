const { app, BrowserWindow, dialog } = require("electron");
const path = require("node:path");
const { spawn } = require("node:child_process");
const http = require("node:http");
const fs = require("node:fs");

let apiProcess;
let mainWindow;

function resourcePath(...parts) {
  return app.isPackaged ? path.join(process.resourcesPath, ...parts) : path.join(__dirname, "..", ...parts);
}

function waitForApi(timeoutMs = 15000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const check = () => {
      const request = http.get("http://127.0.0.1:3000/api/health", (response) => {
        if (response.statusCode === 200) resolve();
        else retry();
      });
      request.on("error", retry);
      request.setTimeout(1000, () => { request.destroy(); retry(); });
    };
    const retry = () => {
      if (Date.now() - started > timeoutMs) reject(new Error("The Ability API did not start."));
      else setTimeout(check, 250);
    };
    check();
  });
}

function startApi() {
  const backendDirectory = resourcePath("backend");
  const server = path.join(backendDirectory, "runtime", "server.cjs");
  const configPath = path.join(backendDirectory, "runtime-config.json");
  let runtimeConfig = {};
  try { runtimeConfig = JSON.parse(fs.readFileSync(configPath, "utf8")); } catch {}
  if (!(runtimeConfig.databaseUrl || process.env.DATABASE_URL) || !(runtimeConfig.jwtSecret || process.env.JWT_SECRET)) {
    dialog.showErrorBox(
      "Ability configuration missing",
      "The desktop API configuration is missing. Run the approved installer/setup that generates runtime-config.json."
    );
    return false;
  }
  const environment = {
    ...process.env,
    ELECTRON_RUN_AS_NODE: "1",
    PORT: String(runtimeConfig.port || 3000),
    DATABASE_URL: runtimeConfig.databaseUrl || process.env.DATABASE_URL,
    JWT_SECRET: runtimeConfig.jwtSecret || process.env.JWT_SECRET,
    JWT_EXPIRES_IN: runtimeConfig.jwtExpiresIn || "8h",
    CORS_ORIGIN: runtimeConfig.corsOrigin || "http://localhost:3000",
    JWT_ISSUER: runtimeConfig.jwtIssuer || "ability-business-center",
    JWT_AUDIENCE: runtimeConfig.jwtAudience || "ability-business-center"
  };
  apiProcess = spawn(process.execPath, [server], {
    cwd: backendDirectory,
    env: environment,
    detached: true,
    windowsHide: true,
    stdio: ["ignore", "pipe", "pipe"]
  });
  const logPath = path.join(app.getPath("userData"), "ability-backend.log");
  apiProcess.stdout?.on("data", (data) => fs.appendFile(logPath, data, () => {}));
  apiProcess.stderr?.on("data", (data) => fs.appendFile(logPath, data, () => {}));
  apiProcess.unref();
  apiProcess.on("error", (error) => dialog.showErrorBox("Ability API failed", error.message));
  return true;
}

async function createWindow() {
  if (!startApi()) return;
  try {
    await waitForApi();
  } catch (error) {
    dialog.showErrorBox("Unable to start Ability Business Center", `${error.message}\nEnsure PostgreSQL is installed, running, and backend/.env points to the ability_business database.`);
    app.quit();
    return;
  }
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true }
  });
  await mainWindow.loadURL("http://127.0.0.1:3000/");
}

app.whenReady().then(createWindow);
app.on("window-all-closed", () => app.quit());
