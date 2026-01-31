const path = require("path");
const fs = require("fs");
const { app } = require("electron");

class StorageManager {
  constructor() {
    this.dataDir = app.getPath("userData");
    this.settingsFile = path.join(this.dataDir, "settings.json");
    this.recentItemsFile = path.join(this.dataDir, "recent-items.json");
    this.favoritesFile = path.join(this.dataDir, "favorites.json");
    this.editorStateFile = path.join(this.dataDir, "editor-state.json");
    
    this.data = {
      settings: {},
      recentItems: [],
      favorites: [],
      editorState: {},
    };
  }

  initialize() {
    // Ensure the directory exists
    if (!fs.existsSync(this.dataDir)) {
      fs.mkdirSync(this.dataDir, { recursive: true });
    }

    // Load existing data
    this.loadData();
    
    // Initialize default settings if empty
    if (Object.keys(this.data.settings).length === 0) {
      this.initializeDefaultSettings();
    }
  }

  loadData() {
    // Load settings
    if (fs.existsSync(this.settingsFile)) {
      try {
        this.data.settings = JSON.parse(fs.readFileSync(this.settingsFile, "utf8"));
      } catch (error) {
        console.error("Failed to load settings:", error);
        this.data.settings = {};
      }
    }

    // Load recent items
    if (fs.existsSync(this.recentItemsFile)) {
      try {
        this.data.recentItems = JSON.parse(fs.readFileSync(this.recentItemsFile, "utf8"));
      } catch (error) {
        console.error("Failed to load recent items:", error);
        this.data.recentItems = [];
      }
    }

    // Load favorites
    if (fs.existsSync(this.favoritesFile)) {
      try {
        this.data.favorites = JSON.parse(fs.readFileSync(this.favoritesFile, "utf8"));
      } catch (error) {
        console.error("Failed to load favorites:", error);
        this.data.favorites = [];
      }
    }

    // Load editor state
    if (fs.existsSync(this.editorStateFile)) {
      try {
        this.data.editorState = JSON.parse(fs.readFileSync(this.editorStateFile, "utf8"));
      } catch (error) {
        console.error("Failed to load editor state:", error);
        this.data.editorState = {};
      }
    }
  }

  saveData(type) {
    try {
      switch (type) {
        case "settings":
          fs.writeFileSync(this.settingsFile, JSON.stringify(this.data.settings, null, 2));
          break;
        case "recentItems":
          fs.writeFileSync(this.recentItemsFile, JSON.stringify(this.data.recentItems, null, 2));
          break;
        case "favorites":
          fs.writeFileSync(this.favoritesFile, JSON.stringify(this.data.favorites, null, 2));
          break;
        case "editorState":
          fs.writeFileSync(this.editorStateFile, JSON.stringify(this.data.editorState, null, 2));
          break;
      }
    } catch (error) {
      console.error(`Failed to save ${type}:`, error);
    }
  }

  initializeDefaultSettings() {
    this.data.settings = {
      theme: "system",
      fontSize: "14",
      tabSize: "2",
      wordWrap: "on",
      locale: "en",
    };
    this.saveData("settings");
  }

  // Settings methods
  getSettings() {
    return { ...this.data.settings };
  }

  updateSettings(settings) {
    this.data.settings = { ...this.data.settings, ...settings };
    this.saveData("settings");
    return this.getSettings();
  }

  // Recent items methods
  getRecentItems(limit = 50) {
    return this.data.recentItems.slice(0, limit);
  }

  addRecentItem(item) {
    const newItem = {
      id: Date.now(),
      toolId: item.toolId,
      input: item.input || null,
      output: item.output || null,
      timestamp: Date.now(),
    };

    this.data.recentItems.unshift(newItem);

    // Keep only last 100 items
    if (this.data.recentItems.length > 100) {
      this.data.recentItems = this.data.recentItems.slice(0, 100);
    }

    this.saveData("recentItems");
    return newItem;
  }

  // Favorites methods
  getFavorites() {
    return [...this.data.favorites];
  }

  addFavorite(toolId) {
    const exists = this.data.favorites.find((fav) => fav.tool_id === toolId);
    if (!exists) {
      this.data.favorites.push({
        tool_id: toolId,
        added_at: Date.now(),
      });
      this.saveData("favorites");
    }
    return this.getFavorites();
  }

  removeFavorite(toolId) {
    this.data.favorites = this.data.favorites.filter((fav) => fav.tool_id !== toolId);
    this.saveData("favorites");
    return this.getFavorites();
  }

  // Editor state methods
  saveEditorState(state) {
    this.data.editorState[state.toolId] = {
      content: state.content || null,
      cursorPosition: state.cursorPosition || {},
      updated_at: Date.now(),
    };
    this.saveData("editorState");
    return true;
  }

  getEditorState() {
    return { ...this.data.editorState };
  }

  // Clear store by name
  clearStore(storeName) {
    switch (storeName) {
      case "settings":
        this.data.settings = {};
        this.initializeDefaultSettings();
        break;
      case "recentItems":
        this.data.recentItems = [];
        this.saveData("recentItems");
        break;
      case "favorites":
        this.data.favorites = [];
        this.saveData("favorites");
        break;
      case "editorState":
        this.data.editorState = {};
        this.saveData("editorState");
        break;
      default:
        throw new Error(`Unknown store name: ${storeName}`);
    }
  }

  close() {
    // Save all data before closing
    this.saveData("settings");
    this.saveData("recentItems");
    this.saveData("favorites");
    this.saveData("editorState");
  }
}

module.exports = StorageManager;
