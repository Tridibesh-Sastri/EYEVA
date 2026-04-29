import { app, BrowserWindow, ipcMain, session } from "electron";
import path from "node:path";
import { EyevaCommand, EyevaStatus, IPC_CHANNELS } from "./ipc";

app.commandLine.appendSwitch("use-fake-ui-for-media-stream");

let mainWindow: BrowserWindow | null = null;
let activeMode: "scroll" | "navigate" = "scroll";

function createMainWindow(): BrowserWindow {
  const preloadPath = path.join(app.getAppPath(), "dist", "app", "electron", "preload.js");
  const uiPath = path.join(app.getAppPath(), "app", "ui", "index.html");

  const window = new BrowserWindow({
    width: 960,
    height: 720,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: preloadPath
    }
  });

  void window.loadFile(uiPath);
  return window;
}

function broadcastStatus(status: EyevaStatus): void {
  if (!mainWindow) {
    return;
  }

  mainWindow.webContents.send(IPC_CHANNELS.status, status);
}

function handleCommand(command: EyevaCommand): void {
  switch (command.type) {
    case "calibrate":
      broadcastStatus({ state: "calibrating", message: "Calibration requested." });
      break;
    case "pause":
      broadcastStatus({ state: "paused", message: "Tracking paused." });
      break;
    case "resume":
      broadcastStatus({ state: "tracking", message: "Tracking resumed." });
      break;
    case "set-mode":
      activeMode = command.payload.mode;
      broadcastStatus({ state: "tracking", message: `Mode set to ${activeMode}.` });
      break;
    default:
      break;
  }

  // TODO: route commands into the core engine.
}

function setupIpc(): void {
  ipcMain.on(IPC_CHANNELS.command, (_event, command: EyevaCommand) => {
    handleCommand(command);
  });
}

app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    if (permission === "media") {
      callback(true);
      return;
    }

    callback(false);
  });

  session.defaultSession.setPermissionCheckHandler((_webContents, permission) => {
    return permission === "media";
  });

  mainWindow = createMainWindow();
  setupIpc();
  broadcastStatus({ state: "idle", message: "Ready for calibration." });
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    mainWindow = createMainWindow();
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
