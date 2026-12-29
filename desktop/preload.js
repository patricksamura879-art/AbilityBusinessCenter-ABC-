const { contextBridge } = require("electron");

contextBridge.exposeInMainWorld("abilityDesktop", { platform: "windows" });
