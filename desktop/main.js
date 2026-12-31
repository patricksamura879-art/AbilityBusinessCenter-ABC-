const { app, BrowserWindow, dialog } = require("electron");
const path = require("node:path");
const { spawn } = require("node:child_process");
const http = require("node:http");
const https = require("node:https");
const fs = require("node:fs");

let apiProcess;
let mainWindow;
let apiPort = 3000;
const sharedOrigin = readSharedOrigin();

function resourcePath(...parts) {
  return app.isPackaged ? path.join(process.resourcesPath, ...parts) : path.join(__dirname, "..", ...parts);
}

function readSharedOrigin() {
  const dataRoot = process.env.ProgramData || "C:\\ProgramData";
  const configPath = path.join(dataRoot, "AbilityBusinessCenterShared", "shared-origin.json");
  let configuredOrigin = process.env.ABILITY_SHARED_ORIGIN;
  try {
    if (!configuredOrigin) configuredOrigin = JSON.parse(fs.readFileSync(configPath, "utf8")).origin;
  } catch {}
  if (!configuredOrigin) return "";
  try {
    const parsed = new URL(configuredOrigin);
    if (parsed.protocol !== "https:" || parsed.username || parsed.password || parsed.pathname !== "/" || parsed.search || parsed.hash) return "";
    return parsed.origin;
  } catch {
    return "";
  }
}

function waitForRemoteApi(origin, timeoutMs = 20000) {
  return new Promise((resolve, reject) => {
    const request = https.get(`${origin}/api/health`, (response) => {
      const chunks = [];
      response.on("data", (chunk) => chunks.push(chunk));
      response.on("end", () => {
        let health;
        try { health = JSON.parse(Buffer.concat(chunks).toString("utf8")); } catch {}
        if (response.statusCode === 200 && health?.status === "ok" && health?.database === "ok") resolve();
        else reject(new Error("The shared Ability service is not ready."));
      });
    });
    request.setTimeout(timeoutMs, () => request.destroy(new Error("Connection timed out.")));
    request.on("error", () => reject(new Error("Could not reach the shared Ability service. Check the internet connection and try again.")));
  });
}

function waitForApi(port, timeoutMs = 15000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const check = () => {
      let settled = false;
      const retry = () => {
        if (settled) return;
        settled = true;
        if (Date.now() - started > timeoutMs) reject(new Error("The Ability API did not start."));
        else setTimeout(check, 250);
      };
      const request = http.get(`http://127.0.0.1:${port}/api/health`, (response) => {
        const chunks = [];
        response.on("data", (chunk) => chunks.push(chunk));
        response.on("end", () => {
          let health;
          try { health = JSON.parse(Buffer.concat(chunks).toString("utf8")); } catch {}
          if (settled) return;
          if (response.statusCode === 200 && health?.status === "ok" && health?.database === "ok") {
            settled = true;
            resolve();
          } else retry();
        });
      });
      request.on("error", retry);
      request.setTimeout(1000, () => { request.destroy(); retry(); });
    };
    check();
  });
}

function startApi() {
  const backendDirectory = resourcePath("backend");
  const server = path.join(backendDirectory, "runtime", "server.cjs");
  const programData = process.env.ProgramData || "C:\\ProgramData";
  const installedConfigPath = path.join(programData, "AbilityBusinessCenter", "runtime-config.json");
  const configPath = app.isPackaged && fs.existsSync(installedConfigPath)
    ? installedConfigPath
    : path.join(backendDirectory, "runtime-config.json");
  let runtimeConfig = {};
  try { runtimeConfig = JSON.parse(fs.readFileSync(configPath, "utf8")); } catch {}
  if (!(runtimeConfig.databaseUrl || process.env.DATABASE_URL) || !(runtimeConfig.jwtSecret || process.env.JWT_SECRET)) {
    dialog.showErrorBox(
      "Ability configuration missing",
      "The desktop API configuration is missing. Run the approved installer/setup that generates runtime-config.json."
    );
    return false;
  }
  apiPort = Number(runtimeConfig.port || 3000);
  if (!Number.isInteger(apiPort) || apiPort < 1 || apiPort > 65535) {
    dialog.showErrorBox("Ability configuration invalid", "The configured local API port is invalid.");
    return false;
  }
  const environment = {
    ...process.env,
    ELECTRON_RUN_AS_NODE: "1",
    PORT: String(apiPort),
    DATABASE_URL: runtimeConfig.databaseUrl || process.env.DATABASE_URL,
    JWT_SECRET: runtimeConfig.jwtSecret || process.env.JWT_SECRET,
    INITIAL_SETUP_TOKEN: runtimeConfig.initialSetupToken || process.env.INITIAL_SETUP_TOKEN,
    UPLOAD_DIR: runtimeConfig.uploadDir || process.env.UPLOAD_DIR,
    JWT_EXPIRES_IN: runtimeConfig.jwtExpiresIn || "8h",
    CORS_ORIGIN: runtimeConfig.corsOrigin || "http://localhost:3000",
    JWT_ISSUER: runtimeConfig.jwtIssuer || "ability-business-center",
    JWT_AUDIENCE: runtimeConfig.jwtAudience || "ability-business-center"
  };
  apiProcess = spawn(process.execPath, [server], {
    cwd: backendDirectory,
    env: environment,
    detached: false,
    windowsHide: true,
    stdio: ["ignore", "pipe", "pipe"]
  });
  const logPath = path.join(app.getPath("userData"), "ability-backend.log");
  apiProcess.stdout?.on("data", (data) => fs.appendFile(logPath, data, () => {}));
  apiProcess.stderr?.on("data", (data) => fs.appendFile(logPath, data, () => {}));
  apiProcess.on("error", (error) => dialog.showErrorBox("Ability API failed", error.message));
  return true;
}

function stopApi() {
  if (apiProcess && !apiProcess.killed) apiProcess.kill("SIGTERM");
}

async function createWindow() {
  if (sharedOrigin) {
    try {
      await waitForRemoteApi(sharedOrigin);
    } catch (error) {
      dialog.showErrorBox("Shared system unavailable", `${error.message}\n\nReconnect to the internet and reopen Ability Business Center.`);
      app.quit();
      return;
    }
    mainWindow = new BrowserWindow({
      width: 1440,
      height: 900,
      minWidth: 1024,
      minHeight: 700,
      autoHideMenuBar: true,
      webPreferences: { contextIsolation: true, nodeIntegration: false }
    });
    mainWindow.webContents.on("will-navigate", (event, targetUrl) => {
      try { if (new URL(targetUrl).origin !== sharedOrigin) event.preventDefault(); }
      catch { event.preventDefault(); }
    });
    await mainWindow.loadURL(`${sharedOrigin}/`);
    return;
  }

  if (!startApi()) return;
  try {
    await waitForApi(apiPort);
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
  await mainWindow.loadURL(`http://127.0.0.1:${apiPort}/`);
}

const hasSingleInstanceLock = app.requestSingleInstanceLock();
if (!hasSingleInstanceLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
  app.on("before-quit", stopApi);
  app.whenReady().then(createWindow);
}
app.on("window-all-closed", () => app.quit());
