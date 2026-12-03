const { app, BrowserWindow, dialog, screen, shell } = require("electron");
const { autoUpdater } = require("electron-updater");
const fs = require("node:fs");
const path = require("node:path");
const { fileURLToPath } = require("node:url");

const APP_ID = "com.amitynode.joborder";
const APP_HTML = path.resolve(__dirname, "../dist-desktop/index.html");
const STATE_FILE = () => path.join(app.getPath("userData"), "window-state.json");
const MIN_WIDTH = 800;
const MIN_HEIGHT = 600;
const APP_TITLE = `Job Order Management System v${app.getVersion().split(".").slice(0, 2).join(".")}`;

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.setAppUserModelId(APP_ID);

  let mainWindow;
  let saveWindowStateTimer;

  function readWindowState() {
    if (!fs.existsSync(STATE_FILE())) return null;

    try {
      const state = JSON.parse(fs.readFileSync(STATE_FILE(), "utf8"));
      if (
        !Number.isFinite(state.x) ||
        !Number.isFinite(state.y) ||
        !Number.isFinite(state.width) ||
        !Number.isFinite(state.height) ||
        state.width < MIN_WIDTH ||
        state.height < MIN_HEIGHT
      ) {
        throw new Error("Saved window state has invalid bounds");
      }

      const display = screen.getAllDisplays().find((display) => {
        const area = display.workArea;
        return (
          state.x < area.x + area.width &&
          state.x + state.width > area.x &&
          state.y < area.y + area.height &&
          state.y + state.height > area.y
        );
      });

      if (!display) return null;

      const area = display.workArea;
      return {
        ...state,
        x: Math.max(area.x, Math.min(state.x, area.x + area.width - MIN_WIDTH)),
        y: Math.max(area.y, Math.min(state.y, area.y + area.height - MIN_HEIGHT)),
        width: Math.min(state.width, Math.max(MIN_WIDTH, area.width)),
        height: Math.min(state.height, Math.max(MIN_HEIGHT, area.height)),
      };
    } catch (error) {
      console.warn("Could not restore saved window state:", error);
      return null;
    }
  }

  function saveWindowState() {
    if (!mainWindow || mainWindow.isDestroyed()) return;

    const bounds = mainWindow.isMaximized()
      ? mainWindow.getNormalBounds()
      : mainWindow.getBounds();

    try {
      fs.writeFileSync(
        STATE_FILE(),
        JSON.stringify({ ...bounds, isMaximized: mainWindow.isMaximized() }),
        "utf8"
      );
    } catch (error) {
      console.error("Could not save window state:", error);
    }
  }

  function scheduleWindowStateSave() {
    clearTimeout(saveWindowStateTimer);
    saveWindowStateTimer = setTimeout(saveWindowState, 250);
  }

  function openExternalUrl(rawUrl) {
    let url;
    try {
      url = new URL(rawUrl);
    } catch (error) {
      console.warn("Blocked malformed external URL:", rawUrl, error);
      return;
    }

    if (!["http:", "https:", "mailto:", "tel:"].includes(url.protocol)) {
      console.warn("Blocked unsupported external URL protocol:", url.protocol);
      return;
    }

    shell.openExternal(url.href).catch((error) => {
      console.error("Could not open external URL:", url.href, error);
    });
  }

  function isApplicationUrl(rawUrl) {
    try {
      const url = new URL(rawUrl);
      return url.protocol === "file:" && path.resolve(fileURLToPath(url)) === APP_HTML;
    } catch {
      return false;
    }
  }

  function createWindow() {
    const state = readWindowState();
    mainWindow = new BrowserWindow({
      title: APP_TITLE,
      width: state?.width ?? 1280,
      height: state?.height ?? 850,
      ...(state ? { x: state.x, y: state.y } : {}),
      minWidth: MIN_WIDTH,
      minHeight: MIN_HEIGHT,
      icon: path.resolve(__dirname, "../public/favicon.ico"),
      show: false,
      webPreferences: {
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
      },
    });

    mainWindow.webContents.setWindowOpenHandler(({ url }) => {
      openExternalUrl(url);
      return { action: "deny" };
    });

    mainWindow.webContents.on("page-title-updated", (event) => {
      event.preventDefault();
      mainWindow.setTitle(APP_TITLE);
    });

    mainWindow.webContents.on("will-navigate", (event, url) => {
      if (isApplicationUrl(url)) return;
      event.preventDefault();
      openExternalUrl(url);
    });

    mainWindow.once("ready-to-show", () => {
      if (state?.isMaximized) mainWindow.maximize();
      mainWindow.show();
    });
    mainWindow.on("resize", scheduleWindowStateSave);
    mainWindow.on("move", scheduleWindowStateSave);
    mainWindow.on("close", () => {
      clearTimeout(saveWindowStateTimer);
      saveWindowState();
    });
    mainWindow.on("closed", () => {
      mainWindow = null;
    });

    mainWindow.loadFile(APP_HTML).catch((error) => {
      console.error("Could not load the bundled Job Order app:", error);
      dialog.showErrorBox(
        "Job Order could not start",
        "The application files could not be loaded. Reinstall Job Order and try again."
      );
      app.quit();
    });
  }

  async function checkForUpdates() {
    if (!app.isPackaged || process.platform !== "win32") return;
    try {
      await autoUpdater.checkForUpdates();
    } catch (error) {
      console.error("Could not check for Job Order updates:", error);
    }
  }

  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.on("update-available", async (info) => {
    try {
      const options = {
        type: "info",
        title: "Job Order update available",
        message: `Version ${info.version} is available.`,
        detail: "Download and install the update now?",
        buttons: ["Download update", "Not now"],
        defaultId: 0,
        cancelId: 1,
      };
      const { response } = mainWindow && !mainWindow.isDestroyed()
        ? await dialog.showMessageBox(mainWindow, options)
        : await dialog.showMessageBox(options);

      if (response === 0) {
        await autoUpdater.downloadUpdate();
      }
    } catch (error) {
      console.error("Could not prompt for or download the Job Order update:", error);
    }
  });
  autoUpdater.on("download-progress", ({ percent }) => {
    console.info(`Job Order update download: ${Math.round(percent)}%`);
  });
  autoUpdater.on("update-downloaded", async (info) => {
    try {
      const options = {
        type: "info",
        title: "Job Order update ready",
        message: `Version ${info.version} has been downloaded.`,
        detail: "Restart Job Order to finish installing the update.",
        buttons: ["Restart now", "Later"],
        defaultId: 0,
        cancelId: 1,
      };
      const { response } = mainWindow && !mainWindow.isDestroyed()
        ? await dialog.showMessageBox(mainWindow, options)
        : await dialog.showMessageBox(options);
      if (response === 0) autoUpdater.quitAndInstall();
    } catch (error) {
      console.error("Could not prompt to install the Job Order update:", error);
    }
  });
  autoUpdater.on("error", (error) => {
    console.error("Job Order updater error:", error);
  });

  app.on("second-instance", () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  });

  app.whenReady().then(() => {
    createWindow();
    setTimeout(() => void checkForUpdates(), 5000);
    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });
}
