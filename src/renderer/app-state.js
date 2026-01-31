// Application state management
// Prevent duplicate definition when this script is accidentally loaded twice
if (typeof window.AppState === 'undefined') {
  class AppState {
  constructor() {
    this.tools = [];
    this.currentTool = null;
    this.favorites = [];
    this.recentItems = [];
    this.theme = "system";
    this.settings = {};
    this.editorStates = {};
  }

  async initialize() {
    await this.loadTools();
    await this.loadSettings();
    await this.loadFavorites();
    await this.loadRecentItems();
    await this.loadEditorStates();
    await this.initializeTheme();
  }

  async loadTools() {
    try {
      this.tools = await window.electronAPI.getAllTools();
      console.warn(`Loaded ${this.tools.length} tools`);
    } catch (error) {
      console.error("Failed to load tools:", error);
    }
  }

  async loadSettings() {
    try {
      this.settings = await window.electronAPI.getSettings();
    } catch (error) {
      console.error("Failed to load settings:", error);
    }
  }

  async loadFavorites() {
    try {
      this.favorites = await window.electronAPI.getFavorites();
    } catch (error) {
      console.error("Failed to load favorites:", error);
    }
  }

  async loadRecentItems() {
    try {
      this.recentItems = await window.electronAPI.getRecentItems();
    } catch (error) {
      console.error("Failed to load recent items:", error);
    }
  }

  async loadEditorStates() {
    try {
      this.editorStates = await window.electronAPI.getEditorState();
    } catch (error) {
      console.error("Failed to load editor states:", error);
    }
  }

  async initializeTheme() {
    try {
      this.theme = await window.electronAPI.getTheme();
      this.applyTheme(this.theme);

      // Listen for native theme changes
      window.electronAPI.onNativeThemeChanged((theme) => {
        if (this.theme === "system") {
          this.applyTheme(theme);
        }
      });
    } catch (error) {
      console.error("Failed to initialize theme:", error);
    }
  }

  applyTheme(theme) {
    document.body.classList.remove("theme-light", "theme-dark", "theme-oatmilk");
    if (theme === "system") {
      // Use native theme detection
      window.electronAPI.getNativeTheme().then((nativeTheme) => {
        document.body.classList.add(`theme-${nativeTheme}`);
      });
    } else {
      document.body.classList.add(`theme-${theme}`);
    }
  }

  async setTheme(theme) {
    try {
      this.theme = await window.electronAPI.setTheme(theme);
      this.applyTheme(theme);
    } catch (error) {
      console.error("Failed to set theme:", error);
    }
  }

  getToolById(toolId) {
    return this.tools.find((tool) => tool.id === toolId);
  }

  getToolsByCategory(category) {
    return this.tools.filter((tool) => tool.category === category);
  }

  isFavorite(toolId) {
    return this.favorites.some((fav) => fav.tool_id === toolId);
  }

  async toggleFavorite(toolId) {
    try {
      if (this.isFavorite(toolId)) {
        this.favorites = await window.electronAPI.removeFavorite(toolId);
      } else {
        this.favorites = await window.electronAPI.addFavorite(toolId);
      }
      return this.isFavorite(toolId);
    } catch (error) {
      console.error("Failed to toggle favorite:", error);
      return false;
    }
  }

  async runTool(toolId, input) {
    // Provide a small test hook: tests can observe `window.__lastInstanceDisposed`
    // to know when the tool run and any internal cleanup have completed.
    try {
      if (typeof window !== 'undefined') window.__lastInstanceDisposed = false;
      const result = await window.electronAPI.runTool(toolId, input);

      // Add to recent items
      await window.electronAPI.addRecentItem({
        toolId,
        input: JSON.stringify(input),
        output: JSON.stringify(result),
      });

      // Reload recent items
      await this.loadRecentItems();

      return result;
    } catch (error) {
      console.error("Failed to run tool:", error);
      throw error;
    } finally {
      try {
        if (typeof window !== 'undefined') window.__lastInstanceDisposed = true;
      } catch (e) {
        // ignore
      }
    }
  }

  async saveEditorState(toolId, content, cursorPosition) {
    try {
      await window.electronAPI.saveEditorState({
        toolId,
        content,
        cursorPosition,
      });
    } catch (error) {
      console.error("Failed to save editor state:", error);
    }
  }

  getEditorState(toolId) {
    return this.editorStates[toolId] || { content: "", cursorPosition: {} };
  }
  }

  // Export singleton instance (guard against duplicate declaration)
  if (typeof window.appState === 'undefined') {
    window.appState = new AppState();
  }

  // Expose the class reference too to detect prior definitions
  window.AppState = AppState;
}
