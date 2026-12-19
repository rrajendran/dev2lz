const { contextBridge, ipcRenderer } = require("electron");

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld("electronAPI", {
  // Tools API
  getAllTools: () => ipcRenderer.invoke("get-all-tools"),
  runTool: (toolId, input) => ipcRenderer.invoke("run-tool", toolId, input),
  // Categories API
  getCanonicalCategories: () => ipcRenderer.invoke("get-canonical-categories"),

  // Theme API
  getTheme: () => ipcRenderer.invoke("get-theme"),
  setTheme: (theme) => ipcRenderer.invoke("set-theme", theme),
  getNativeTheme: () => ipcRenderer.invoke("get-native-theme"),
  onNativeThemeChanged: (callback) => {
    ipcRenderer.on("native-theme-changed", (event, theme) => callback(theme));
  },

  // Settings API
  getSettings: () => ipcRenderer.invoke("get-settings"),
  updateSettings: (settings) => ipcRenderer.invoke("update-settings", settings),

  // Recent items API
  getRecentItems: () => ipcRenderer.invoke("get-recent-items"),
  addRecentItem: (item) => ipcRenderer.invoke("add-recent-item", item),

  // Favorites API
  getFavorites: () => ipcRenderer.invoke("get-favorites"),
  addFavorite: (toolId) => ipcRenderer.invoke("add-favorite", toolId),
  removeFavorite: (toolId) => ipcRenderer.invoke("remove-favorite", toolId),

  // Editor state API
  saveEditorState: (state) => ipcRenderer.invoke("save-editor-state", state),
  getEditorState: () => ipcRenderer.invoke("get-editor-state"),
  clearStore: (storeName) => ipcRenderer.invoke("clear-store", storeName),

  // Update API
  onUpdateAvailable: (callback) => {
    ipcRenderer.on("update-available", (event, info) => callback(info));
  },
  onUpdateDownloaded: (callback) => {
    ipcRenderer.on("update-downloaded", (event, info) => callback(info));
  },

  // Diagram detach API
  openDiagramWindow: () => ipcRenderer.invoke('open-diagram-window'),
  openMermaidFiles: () => ipcRenderer.invoke("open-mermaid-files"),
  saveMermaidFile: (payload) => ipcRenderer.invoke("save-mermaid-file", payload),
  openMarkdownFile: () => ipcRenderer.invoke("open-markdown-file"),
  saveMarkdownFile: (payload) => ipcRenderer.invoke("save-markdown-file", payload),
  saveTextFile: (payload) => ipcRenderer.invoke("save-text-file", payload),
  onFileMenuAction: (callback) => {
    ipcRenderer.on("file-menu-action", (_event, action) => callback(action));
  },
  onDiagramWindowClosed: (callback) => {
    ipcRenderer.on('diagram-window-closed', () => callback());
  },
});
