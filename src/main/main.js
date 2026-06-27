const { app, BrowserWindow, ipcMain, nativeTheme } = require("electron");
const path = require("path");
const { autoUpdater } = require("electron-updater");
const { PluginManager } = require("../../plugin-manager.js");
const StorageManager = require("./storage-manager.js");

// Keep a global reference of the window object
let mainWindow;
let diagramDetachWindow = null;
let pluginManager;
let storageManager;

// Determine if running in development mode
const isDev = process.argv.includes("--dev") || process.env.NODE_ENV === "development";

function createWindow() {
  // Create the browser window
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, "preload.js"),
    },
    titleBarStyle: "hiddenInset",
    show: false,
  });

  // Load the index.html
  mainWindow.loadFile(path.join(__dirname, "../renderer/compiled/index.html"));

  // Show window when ready
  mainWindow.once("ready-to-show", () => {
    mainWindow.show();
  });

  // Open DevTools in development mode
  if (isDev) {
    mainWindow.webContents.openDevTools();
  }

  // Handle window closed
  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

// Initialize plugin manager and storage
function initializeApp() {
  pluginManager = new PluginManager();
  pluginManager.registerBuiltInPlugins();

  storageManager = new StorageManager();
  storageManager.initialize();
}

// Auto-updater configuration
function configureAutoUpdater() {
  if (isDev) {
    return; // Skip auto-update in dev mode
  }

  autoUpdater.checkForUpdatesAndNotify();

  autoUpdater.on("update-available", (info) => {
    mainWindow.webContents.send("update-available", info);
  });

  autoUpdater.on("update-downloaded", (info) => {
    mainWindow.webContents.send("update-downloaded", info);
  });

  autoUpdater.on("error", (err) => {
    console.error("Auto-updater error:", err);
  });
}

// IPC Handlers

// Get all available tools
ipcMain.handle("get-all-tools", async () => {
  try {
    return pluginManager.getAllTools();
  } catch (error) {
    console.error("Error getting tools:", error);
    throw error;
  }
});

// Expose canonical categories and display mapping
ipcMain.handle("get-canonical-categories", async () => {
  try {
    const { canonicalCategories, categoryDisplay } = require("../../plugin-manager.js");
    return { canonicalCategories, categoryDisplay };
  } catch (error) {
    console.error("Error getting categories:", error);
    return { canonicalCategories: [], categoryDisplay: {} };
  }
});

// Run a specific tool
ipcMain.handle("run-tool", async (event, toolId, input) => {
  try {
    return await pluginManager.runTool(toolId, input);
  } catch (error) {
    console.error("Error running tool:", error);
    
    // Show validation errors as Electron notifications
    if (error.isValidationError) {
      const { Notification } = require('electron');
      new Notification({
        title: 'Validation Error',
        body: error.message,
        icon: undefined,
      }).show();
    }
    
    throw error;
  }
});

// Theme management
ipcMain.handle("get-theme", async () => {
  const settings = storageManager.getSettings();
  return settings.theme || "system";
});

ipcMain.handle("set-theme", async (event, theme) => {
  storageManager.updateSettings({ theme });

  // nativeTheme.themeSource only accepts 'system', 'light', or 'dark'
  if (theme === "system" || theme === "light" || theme === "dark") {
    nativeTheme.themeSource = theme;
  }

  return theme;
});

ipcMain.handle("get-native-theme", async () => {
  return nativeTheme.shouldUseDarkColors ? "dark" : "light";
});

// Settings management
ipcMain.handle("get-settings", async () => {
  return storageManager.getSettings();
});

ipcMain.handle("update-settings", async (event, settings) => {
  return storageManager.updateSettings(settings);
});

// Recent items and favorites
ipcMain.handle("get-recent-items", async () => {
  return storageManager.getRecentItems();
});

ipcMain.handle("add-recent-item", async (event, item) => {
  return storageManager.addRecentItem(item);
});

ipcMain.handle("get-favorites", async () => {
  return storageManager.getFavorites();
});

ipcMain.handle("add-favorite", async (event, toolId) => {
  return storageManager.addFavorite(toolId);
});

ipcMain.handle("remove-favorite", async (event, toolId) => {
  return storageManager.removeFavorite(toolId);
});

// Editor state persistence
ipcMain.handle("save-editor-state", async (event, state) => {
  return storageManager.saveEditorState(state);
});

ipcMain.handle("get-editor-state", async () => {
  return storageManager.getEditorState();
});

// Clear store
ipcMain.handle("clear-store", async (event, storeName) => {
  return storageManager.clearStore(storeName);
});

// Open detached diagram window
ipcMain.handle('open-diagram-window', async () => {
  if (diagramDetachWindow && !diagramDetachWindow.isDestroyed()) {
    diagramDetachWindow.focus();
    return;
  }

  diagramDetachWindow = new BrowserWindow({
    width: 900,
    height: 700,
    minWidth: 400,
    minHeight: 300,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
    title: 'Mermaid Diagram',
    titleBarStyle: 'hiddenInset',
    show: false,
  });

  diagramDetachWindow.loadFile(path.join(__dirname, '../renderer/compiled/diagram-detach.html'));

  diagramDetachWindow.once('ready-to-show', () => {
    diagramDetachWindow.show();
  });

  diagramDetachWindow.on('closed', () => {
    diagramDetachWindow = null;
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('diagram-window-closed');
    }
  });
});

// App lifecycle
app.whenReady().then(() => {
  initializeApp();
  createWindow();
  configureAutoUpdater();

  // Set dock icon on macOS if available (only when app is packaged)
  if (process.platform === 'darwin' && app.isPackaged) {
    try {
      const dockIconPath = path.join(__dirname, '..', '..', 'assets', 'icons', 'mac', 'icon.icns');
      const { nativeImage } = require('electron');
      const fs = require('fs');
      if (fs.existsSync(dockIconPath)) {
        const img = nativeImage.createFromPath(dockIconPath);
        const isEmpty = (typeof img.isEmpty === 'function') ? img.isEmpty() : !!img.isEmpty;
        if (!isEmpty) {
          app.dock.setIcon(img);
        } else {
          console.warn('Dock icon exists but failed to load image from', dockIconPath);
        }
      }
    } catch (err) {
      console.warn('Failed to set dock icon:', err);
    }
  }

  app.on("activate", () => {
    // On macOS, re-create window when dock icon is clicked
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  // On macOS, apps stay active until user quits explicitly
  if (process.platform !== "darwin") {
    app.quit();
  }
});

// Listen for theme changes
nativeTheme.on("updated", () => {
  if (mainWindow) {
    mainWindow.webContents.send("native-theme-changed", nativeTheme.shouldUseDarkColors ? "dark" : "light");
  }
});
