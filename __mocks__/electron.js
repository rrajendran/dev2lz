// Minimal electron mock used for Jest unit tests
module.exports = {
  app: { whenReady: async () => {}, on: () => {}, quit: () => {} },
  BrowserWindow: class {
    constructor() { this.webContents = { send: () => {}, openDevTools: () => {}, on: () => {} }; }
    loadFile() {}
    once() {}
    on() {}
  },
  ipcMain: { handle: () => {}, on: () => {} },
  nativeTheme: { shouldUseDarkColors: false, on: () => {}, themeSource: 'system' },
};
