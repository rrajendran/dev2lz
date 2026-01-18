// Main application entry point
/* global appState */
/* exported capitalizeFirst, getToolIcon, toggleAllCategories */

// Initialize app when DOM is ready
document.addEventListener("DOMContentLoaded", async () => {
  try {
    console.warn("Initializing Dev2lz...");

    // Initialize application state
    await appState.initialize();

    // Initialize UI components
    initializeSidebar();
    initializeCommandPalette();
    initializeToolArea();
    initializeSettingsPage();

    // Setup event listeners
    setupGlobalEventListeners();

    console.warn("Dev2lz initialized successfully");
  } catch (error) {
    console.error("Failed to initialize application:", error);
    showError("Failed to initialize application. Please restart.");
  }
});

// Diagnostic: provide a safe global reference if some inline handler expects `dragEvent`
try {
  if (typeof window !== 'undefined' && typeof window.dragEvent === 'undefined') {
    // Define a harmless placeholder so references to `dragEvent` do not throw
    Object.defineProperty(window, 'dragEvent', {
      configurable: true,
      enumerable: false,
      get() { return null; },
    });
  }
} catch (e) {
  // ignore silently if environment doesn't allow window writes
}

// Additional defensive getter: ensure unguarded references to `dragEvent` don't throw
try {
  if (typeof window !== 'undefined' && typeof window.dragEvent === 'undefined') {
    Object.defineProperty(window, 'dragEvent', {
      configurable: true,
      enumerable: false,
      get() { return null; },
    });
  }
} catch (e) {
  // noop
}

// Diagnostic: capture uncaught errors and log stack traces for easier debugging
if (typeof window !== 'undefined') {
  window.addEventListener('error', (ev) => {
    try {
      if (ev && ev.error) {
        console.warn('Global error captured:', ev.error, ev.error.stack || ev.error.message || ev.message);
      } else {
        console.warn('Global error captured:', ev.message || ev);
      }
    } catch (e) {
      console.warn('Failed to log global error', e);
    }
  });
  window.addEventListener('unhandledrejection', (ev) => {
    try {
      if (ev && ev.reason) {
        console.warn('Unhandled rejection captured:', ev.reason, ev.reason.stack || ev.reason.message || ev);
      } else {
        console.warn('Unhandled rejection captured:', ev);
      }
    } catch (e) {
      console.warn('Failed to log unhandled rejection', e);
    }
  });
}

// Create tool item element
function createToolItem(tool) {
  const item = document.createElement("div");
  item.className = "tool-item";
  item.dataset.toolId = tool.id;

  const isFav = appState.isFavorite(tool.id);

  item.innerHTML = `
    <div class="tool-info">
      <div class="tool-name">${tool.name}</div>
      <div class="tool-description">${tool.description}</div>
    </div>
    <button class="favorite-btn ${isFav ? "active" : ""}" data-tool-id="${tool.id}" title="Toggle Favorite">
      <i class="fas fa-star"></i>
    </button>
  `;

  const info = item.querySelector(".tool-info");
  if (info) info.addEventListener("click", () => selectTool(tool.id));

  const favBtn = item.querySelector(".favorite-btn");
  if (favBtn) {
    favBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      const btn = e.target.closest('.favorite-btn');
      const isFavorite = await appState.toggleFavorite(tool.id);
      if (btn) btn.classList.toggle("active", isFavorite);
      renderFavorites();
    });
  }

  return item;
}

// Saved nodes when hiding tool UI for settings
// NOTE: No longer using DOM removal/restoration - just toggling display styles now

// Render favorites section
function renderFavorites() {
  const favoritesContainer = document.querySelector(".favorites-list");
  if (!favoritesContainer) return;

  favoritesContainer.innerHTML = "";

  if (!appState || !Array.isArray(appState.favorites) || appState.favorites.length === 0) {
    favoritesContainer.innerHTML = '<div class="empty-state">No favorites yet</div>';
    return;
  }

  appState.favorites.forEach((fav) => {
    const tool = appState.getToolById(fav.tool_id);
    if (tool) {
      const toolItem = createToolItem(tool);
      favoritesContainer.appendChild(toolItem);
    }
  });
}

// Initialize sidebar
function initializeSidebar() {
  const sidebar = document.getElementById("sidebar");
  if (!sidebar) return;

  // Fetch canonical categories/display mapping from main process
  window.electronAPI.getCanonicalCategories().then((res) => {
    const categories = (res && Array.isArray(res.canonicalCategories))
      ? res.canonicalCategories
      : [
          'case_conversion',
          'whitespace_and_formatting',
          'encoding_and_decoding',
          'character_transformations',
          'cleanup_and_sanitization',
          'search_and_replace',
          'text_numeric',
          'hashing',
          'escaping'
        ];

    // Format category names: remove underscores and capitalize each word
    const formatCategoryName = (cat) => {
      return cat.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
    };
    const categoryDisplay = res && res.categoryDisplay ? res.categoryDisplay : {};

    const categoriesContainer = sidebar.querySelector(".categories");

    categories.forEach((category, index) => {
      const tools = appState.getToolsByCategory(category);
      if (tools.length === 0) return;

      const isFirstCategory = index === 0;
      const categorySection = document.createElement("div");
      categorySection.className = "category-section";
      categorySection.innerHTML = `
      <div class="category-header">
        <button class="toggle-category icon-btn" data-category="${category}" aria-expanded="${isFirstCategory}" title="Collapse/Expand">
          <svg class="chev" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" style="transform: rotate(${isFirstCategory ? '180deg' : '0deg'})"><path fill="currentColor" d="M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6z"/></svg>
        </button>
        <h3 class="category-title">${categoryDisplay[category] || formatCategoryName(category)}</h3>
      </div>
      <div class="tools-list" data-category="${category}" style="display: ${isFirstCategory ? 'flex' : 'none'}"></div>
    `;

      const toolsList = categorySection.querySelector(".tools-list");
      tools.forEach((tool) => {
        const toolItem = createToolItem(tool);
        toolsList.appendChild(toolItem);
      });

      // Attach a direct click handler for the toggle button
      const toggleBtn = categorySection.querySelector('.toggle-category');
      if (toggleBtn) {
        toggleBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          const isHidden = toolsList.style.display === 'none';
          toolsList.style.display = isHidden ? 'flex' : 'none';
          const svg = toggleBtn.querySelector('svg.chev');
          if (svg) {
            svg.style.transform = isHidden ? 'rotate(180deg)' : 'rotate(0deg)';
          }
          toggleBtn.setAttribute('aria-expanded', String(!isHidden));
        });
      }

      categoriesContainer.appendChild(categorySection);
    });

    // Render favorites
    renderFavorites();
  }).catch((err) => {
    console.warn('Failed to load canonical categories, falling back to built-in list', err);
  });
}
// Select and display a tool
async function selectTool(toolId) {
  const tool = appState.getToolById(toolId);
  if (!tool) return;

  appState.currentTool = tool;

  // Update UI
  document.querySelectorAll(".tool-item").forEach((item) => {
    item.classList.toggle("active", item.dataset.toolId === toolId);
  });

  // Render tool interface
  renderToolInterface(tool);
}

// Render tool interface
function renderToolInterface(tool) {
  const toolArea = document.getElementById("tool-area");
  if (!toolArea) return;

  const editorState = appState.getEditorState(tool.id);

  // Switch to index view (shows editors, run/clear buttons)
  showIndexView();

  // Update header/meta
  const titleEl = document.getElementById('tool-title');
  const descEl = document.getElementById('tool-desc');
  if (titleEl) titleEl.textContent = tool.name;
  if (descEl) descEl.textContent = tool.description;

  // Populate existing editor containers
  const inputContainer = document.getElementById('input-editor');
  const outputContainer = document.getElementById('output-editor');
  if (inputContainer) inputContainer.innerHTML = '';
  if (outputContainer) outputContainer.innerHTML = '';

  // Initialize editors (Monaco placeholder)
  initializeEditors(tool, editorState);

  // Wire action buttons that are part of the persistent header
  const runBtn = document.getElementById('run-tool-btn');
  const clearBtn = document.getElementById('clear-btn');
  if (runBtn) runBtn.onclick = () => runCurrentTool();
  if (clearBtn) clearBtn.onclick = () => clearEditors();
}

// Initialize editors (Monaco placeholder)
function initializeEditors(tool, editorState) {
  // For now, use simple textareas as placeholders
  const inputContainer = document.getElementById("input-editor");
  const outputContainer = document.getElementById("output-editor");

  inputContainer.innerHTML = `<textarea id="input-textarea" class="simple-editor" placeholder="Enter input...">${editorState.content || ""}</textarea>`;
  outputContainer.innerHTML = `<textarea id="output-textarea" class="simple-editor" readonly placeholder="Output will appear here..."></textarea>`;

  // Auto-save editor state
  const inputTextarea = document.getElementById("input-textarea");
  let saveTimeout;
  inputTextarea.addEventListener("input", () => {
    clearTimeout(saveTimeout);
    saveTimeout = setTimeout(() => {
      appState.saveEditorState(tool.id, inputTextarea.value, {});
    }, 500);
  });

  // Attach status update listeners for these textareas
  function computeStats(text) {
    const lines = text.split('\n');
    const lineCount = lines.length;
    const charCount = text.length;
    const encoding = 'utf-8';
    const spaces = (text.match(/\t/g) || []).length ? 'tab' : 'spaces';
    return { lineCount, charCount, encoding, spaces };
  }

  function updateStatusForTextarea(textarea) {
    if (!textarea) return;
    // Keep stats computation for potential future use, but do not emit unused variables
    const _stats = computeStats(textarea.value || '');
    const _pos = textarea.selectionStart || 0;
    // cursor position computed if needed in future
    void _stats; void _pos;
  }

  const outputTextarea = document.getElementById('output-textarea');
  if (inputTextarea) {
    ['input','click','keyup','select'].forEach(evt => inputTextarea.addEventListener(evt, () => updateStatusForTextarea(inputTextarea)));
    // initial
    setTimeout(() => updateStatusForTextarea(inputTextarea), 50);
  }
  if (outputTextarea) {
    ['input','click','keyup','select'].forEach(evt => outputTextarea.addEventListener(evt, () => updateStatusForTextarea(outputTextarea)));
    setTimeout(() => updateStatusForTextarea(outputTextarea), 50);
  }
}

// Run current tool
async function runCurrentTool() {
  if (!appState.currentTool) return;

  const inputTextarea = document.getElementById("input-textarea");
  const outputTextarea = document.getElementById("output-textarea");
  const runBtn = document.getElementById("run-tool-btn");

  if (!inputTextarea || !outputTextarea) return;

  try {
    runBtn.disabled = true;
    runBtn.textContent = "Running...";

    // Prepare input based on tool requirements
    const input = prepareToolInput(appState.currentTool, inputTextarea.value);

    // Run tool
    const result = await appState.runTool(appState.currentTool.id, input);

    // Display result
    outputTextarea.value = formatToolOutput(appState.currentTool, result);

    showSuccess("Tool executed successfully");
  } catch (error) {
    console.error("Tool execution error:", error);
    showError(`Error: ${error.message}`);
    outputTextarea.value = `Error: ${error.message}`;
  } finally {
    runBtn.disabled = false;
    runBtn.textContent = "Run";
  }
}

// Prepare tool input based on tool requirements
function prepareToolInput(tool, inputText) {
  const input = {};

  tool.inputs.forEach((inputDef) => {
    if (inputDef.type === "string") {
      input[inputDef.name] = inputText;
    } else if (inputDef.type === "object") {
      try {
        input[inputDef.name] = JSON.parse(inputText);
      } catch {
        input[inputDef.name] = inputText;
      }
    } else if (inputDef.type === "number") {
      input[inputDef.name] = parseInt(inputText) || 1;
    } else if (inputDef.type === "boolean") {
      input[inputDef.name] = inputText.toLowerCase() === "true";
    }
  });

  return input;
}

// Format tool output
function formatToolOutput(tool, result) {
  if (typeof result === "string") return result;

  // For array outputs (like UUID generator)
  if (Array.isArray(result)) {
    return result.join("\n");
  }

  // For object outputs
  const outputKeys = tool.outputs.map((o) => o.name);
  if (outputKeys.length === 1 && result[outputKeys[0]]) {
    const value = result[outputKeys[0]];
    return Array.isArray(value) ? value.join("\n") : String(value);
  }

  return JSON.stringify(result, null, 2);
}

// Clear editors
function clearEditors() {
  const inputTextarea = document.getElementById("input-textarea");
  const outputTextarea = document.getElementById("output-textarea");

  if (inputTextarea) inputTextarea.value = "";
  if (outputTextarea) outputTextarea.value = "";
}

// Initialize command palette
function initializeCommandPalette() {
  const palette = document.getElementById("command-palette");
  if (!palette) return;

  // Show/hide with Cmd/Ctrl+K
  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "k") {
      e.preventDefault();
      toggleCommandPalette();
    }
  });

  // Search functionality
  const searchInput = palette.querySelector("#palette-search");
  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      filterTools(e.target.value);
    });
  }
}

// Toggle command palette
function toggleCommandPalette() {
  const palette = document.getElementById("command-palette");
  if (!palette) return;

  const isVisible = palette.classList.contains("visible");
  palette.classList.toggle("visible", !isVisible);

  if (!isVisible) {
    const searchInput = palette.querySelector("#palette-search");
    if (searchInput) {
      searchInput.focus();
      renderPaletteTools();
    }
  }
}

// Render tools in command palette
function renderPaletteTools(filter = "") {
  const resultsList = document.getElementById("palette-results");
  if (!resultsList) return;

  const filteredTools = appState.tools.filter((tool) => {
    if (!filter) return true;
    const searchStr = filter.toLowerCase();
    return (
      tool.name.toLowerCase().includes(searchStr) ||
      tool.description.toLowerCase().includes(searchStr) ||
      tool.id.toLowerCase().includes(searchStr)
    );
  });

  resultsList.innerHTML = "";

  if (filteredTools.length === 0) {
    resultsList.innerHTML = '<div class="empty-state">No tools found</div>';
    return;
  }

  filteredTools.forEach((tool) => {
    const item = document.createElement("div");
    item.className = "palette-item";
    item.innerHTML = `
      <div class="tool-info">
        <div class="tool-name">${tool.name}</div>
        <div class="tool-category">${tool.category}</div>
      </div>
    `;

    item.addEventListener("click", () => {
      selectTool(tool.id);
      toggleCommandPalette();
    });

    resultsList.appendChild(item);
  });
}

// Filter tools
function filterTools(query) {
  renderPaletteTools(query);
}

// ============================================================================
// VIEW ORCHESTRATION - Separate handlers for index page vs settings page
// ============================================================================

// Show the index page view (tools/conversions)
function showIndexView() {
  console.log('showIndexView() called');
  
  // Hide settings
  const settingsWrapper = document.getElementById('settings-wrapper');
  if (settingsWrapper) {
    settingsWrapper.style.display = 'none';
    console.log('Hidden settings-wrapper, display:', window.getComputedStyle(settingsWrapper).display);
  } else {
    console.warn('settings-wrapper NOT FOUND');
  }

  // Show editor-split
  const editorSplit = document.querySelector('.editor-split');
  if (editorSplit) {
    editorSplit.style.display = '';
    console.log('Shown editor-split, display:', window.getComputedStyle(editorSplit).display);
  } else {
    console.warn('editor-split NOT FOUND');
  }

  // Show run/clear buttons
  const runBtn = document.getElementById('run-tool-btn');
  const clearBtn = document.getElementById('clear-btn');
  const toolActions = document.querySelector('.tool-actions');
  if (runBtn) {
    runBtn.style.display = '';
    console.log('Shown run button, display:', window.getComputedStyle(runBtn).display);
  } else {
    console.warn('run-tool-btn NOT FOUND');
  }
  if (clearBtn) {
    clearBtn.style.display = '';
    console.log('Shown clear button, display:', window.getComputedStyle(clearBtn).display);
  } else {
    console.warn('clear-btn NOT FOUND');
  }
  if (toolActions) {
    toolActions.style.display = '';
    console.log('Shown tool-actions, display:', window.getComputedStyle(toolActions).display);
  } else {
    console.warn('tool-actions NOT FOUND');
  }

  // Show input/output panes (not needed since editor-split shows them)
  const inputPane = document.getElementById('input-pane');
  const outputPane = document.getElementById('output-pane');
  if (inputPane) {
    inputPane.style.display = '';
    console.log('Input pane display:', window.getComputedStyle(inputPane).display);
  } else {
    console.warn('input-pane NOT FOUND');
  }
  if (outputPane) {
    outputPane.style.display = '';
    console.log('Output pane display:', window.getComputedStyle(outputPane).display);
  } else {
    console.warn('output-pane NOT FOUND');
  }
}

// Show the settings page view
function showSettingsView() {
  console.log('showSettingsView() called');
  
  // Hide editor-split
  const editorSplit = document.querySelector('.editor-split');
  if (editorSplit) {
    editorSplit.style.display = 'none';
    console.log('Hidden editor-split, display:', window.getComputedStyle(editorSplit).display);
  } else {
    console.warn('editor-split NOT FOUND');
  }

  // Hide run/clear buttons
  const runBtn = document.getElementById('run-tool-btn');
  const clearBtn = document.getElementById('clear-btn');
  const toolActions = document.querySelector('.tool-actions');
  if (runBtn) {
    runBtn.style.display = 'none';
    console.log('Hidden run button, display:', window.getComputedStyle(runBtn).display);
  } else {
    console.warn('run-tool-btn NOT FOUND');
  }
  if (clearBtn) {
    clearBtn.style.display = 'none';
    console.log('Hidden clear button, display:', window.getComputedStyle(clearBtn).display);
  } else {
    console.warn('clear-btn NOT FOUND');
  }
  if (toolActions) {
    toolActions.style.display = 'none';
    console.log('Hidden tool-actions, display:', window.getComputedStyle(toolActions).display);
  } else {
    console.warn('tool-actions NOT FOUND');
  }

  // Show settings wrapper
  const settingsWrapper = document.getElementById('settings-wrapper');
  if (settingsWrapper) {
    settingsWrapper.style.display = 'block';
    console.log('Shown settings-wrapper, display:', window.getComputedStyle(settingsWrapper).display);
    console.log('settings-wrapper visibility:', window.getComputedStyle(settingsWrapper).visibility);
    console.log('settings-wrapper height:', window.getComputedStyle(settingsWrapper).height);
    
    // Check if settings content is inside
    const settingsView = settingsWrapper.querySelector('.settings-view');
    if (settingsView) {
      console.log('settings-view found, display:', window.getComputedStyle(settingsView).display);
    } else {
      console.warn('.settings-view NOT FOUND inside wrapper');
    }
  } else {
    console.warn('settings-wrapper NOT FOUND');
  }

  // Update title
  const titleEl = document.getElementById('tool-title');
  const descEl = document.getElementById('tool-desc');
  if (titleEl) titleEl.textContent = 'Settings';
  if (descEl) descEl.textContent = 'Configure Dev2lz preferences';

  // Wire up theme toggle button
  const themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) {
    const newThemeToggle = themeToggle.cloneNode(true);
    themeToggle.parentNode.replaceChild(newThemeToggle, themeToggle);
    
    newThemeToggle.addEventListener('click', () => {
      const newTheme = appState.theme === 'dark' ? 'light' : 'dark';
      appState.setTheme(newTheme);
      const label = document.getElementById('theme-label');
      if (label) label.textContent = newTheme === 'dark' ? 'Dark' : 'Light';
    });
    
    const label = document.getElementById('theme-label');
    if (label) label.textContent = appState.theme === 'dark' ? 'Dark' : 'Light';
  }

  // Wire up VS Code theme toggle
  const vsBtn = document.getElementById('vscode-theme-toggle');
  if (vsBtn) {
    const newVsBtn = vsBtn.cloneNode(true);
    vsBtn.parentNode.replaceChild(newVsBtn, vsBtn);
    newVsBtn.addEventListener('click', () => toggleVSCodeTheme());
  }

  applySavedVSCodeTheme();
}

// Initialize tool area - sets up the index page view on load
function initializeToolArea() {
  const toolArea = document.getElementById("tool-area");
  if (!toolArea) return;

  // Show index view by default
  showIndexView();

  const titleEl = document.getElementById('tool-title');
  const descEl = document.getElementById('tool-desc');
  if (titleEl) titleEl.textContent = 'Welcome to Dev2lz';
  if (descEl) descEl.textContent = 'Select a tool from the sidebar or press Cmd/Ctrl+K to open the command palette';

  // Populate editors with welcome placeholders
  const inputContainer = document.getElementById('input-editor');
  const outputContainer = document.getElementById('output-editor');
  if (inputContainer) inputContainer.innerHTML = `<div class="welcome-pane"><h3>Input</h3><p>Choose a tool to start.</p></div>`;
  if (outputContainer) outputContainer.innerHTML = `<div class="welcome-pane"><h3>Output</h3><p>Tool output will appear here.</p></div>`;

  // Ensure run button shows shortcut hint
  const runBtn = document.getElementById('run-tool-btn');
  if (runBtn) {
    const isMac = navigator.platform.toLowerCase().includes('mac');
    runBtn.textContent = `Run ${isMac ? '⌘⏎' : 'Ctrl+Enter'}`;
  }
}

// Initialize settings page
function initializeSettingsPage() {
  const settingsBtn = document.getElementById('open-settings-btn');
  if (settingsBtn) {
    settingsBtn.addEventListener('click', () => {
      showSettingsView();
    });
  }
}

// Handle settings partial internal navigation
document.addEventListener('click', (e) => {
  const target = e.target;
  if (!target) return;
  const anchor = target.closest && target.closest('a[data-panel]');
  if (anchor) {
    e.preventDefault();
    const panel = anchor.getAttribute('data-panel');
    if (!panel) return;
    // deactivate all anchors
    document.querySelectorAll('.settings-nav a').forEach((a) => a.classList.remove('active'));
    anchor.classList.add('active');
    // hide all panels
    document.querySelectorAll('.settings-panel').forEach((p) => p.style.display = 'none');
    const el = document.getElementById(panel);
    if (el) el.style.display = 'block';
  }
});



// VS Code palette toggle
async function applySavedVSCodeTheme() {
  try {
    const settings = await window.electronAPI.getSettings();
    const vscodeTheme = settings && settings.vscodeTheme ? settings.vscodeTheme : null;
    if (vscodeTheme) {
      document.body.classList.remove('vscode-dark','vscode-light');
      document.body.classList.add(vscodeTheme === 'dark' ? 'vscode-dark' : 'vscode-light');
    }
    updateVSCodeToggleLabel();
  } catch (err) {
    console.warn('Failed to apply saved VS Code theme', err);
  }
}

function updateVSCodeToggleLabel() {
  const btn = document.getElementById('vscode-theme-toggle');
  if (!btn) return;
  const isDark = document.body.classList.contains('vscode-dark');
  btn.textContent = isDark ? 'VS-dark' : 'VS-light';
}

async function toggleVSCodeTheme() {
  const btn = document.getElementById('vscode-theme-toggle');
  if (!btn) return;
  const isDark = document.body.classList.contains('vscode-dark');
  const newTheme = isDark ? 'light' : 'dark';
  document.body.classList.remove('vscode-dark','vscode-light');
  document.body.classList.add(newTheme === 'dark' ? 'vscode-dark' : 'vscode-light');
  updateVSCodeToggleLabel();
  try {
    await window.electronAPI.updateSettings({ vscodeTheme: newTheme });
  } catch (err) {
    console.warn('Failed to persist VS Code theme setting', err);
  }
}

// Setup global event listeners
function setupGlobalEventListeners() {
  // Close command palette on Escape
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      const palette = document.getElementById("command-palette");
      if (palette && palette.classList.contains("visible")) {
        toggleCommandPalette();
      }
    }
  });

  // Listen for updates
    window.electronAPI.onUpdateAvailable((info) => {
      showNotification(`Update available: v${info.version}`);
    });

    window.electronAPI.onUpdateDownloaded((_info) => {
      showNotification("Update downloaded. Restart to install.", true);
    });
}

// Utility functions
function capitalizeFirst(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function getToolIcon(category) {
  const icons = {
    converter: "🔄",
    formatter: "✨",
    generator: "🎲",
  };
  return icons[category] || "🔧";
}

// Expose some helpers on window to mark them as intentionally exported/used
try { window.capitalizeFirst = capitalizeFirst; window.getToolIcon = getToolIcon; window.toggleAllCategories = toggleAllCategories; } catch (e) { /* ignore in non-browser environments */ }

function showSuccess(message) {
  showStatus(message, "success");
}

function showError(message) {
  showStatus(message, "error");
}

function showStatus(message, type = "info") {
  const statusMessage = document.getElementById("status-message");
  if (!statusMessage) return;

  statusMessage.textContent = message;
  statusMessage.className = `status-${type}`;

  setTimeout(() => {
    statusMessage.textContent = "Ready";
    statusMessage.className = "";
  }, 3000);
}

function showNotification(message, persistent = false) {
  // Simple notification implementation
  const notification = document.createElement("div");
  notification.className = "notification";
  notification.textContent = message;

  document.body.appendChild(notification);

  if (!persistent) {
    setTimeout(() => {
      notification.remove();
    }, 5000);
  }
}

// Toggle all categories collapse/expand
function toggleAllCategories(expand = true) {
  document.querySelectorAll('.category-section').forEach((section) => {
    const list = section.querySelector('.tools-list');
    const btn = section.querySelector('.toggle-category i');
    if (list) {
      list.style.display = expand ? 'flex' : 'none';
      if (btn) btn.classList.toggle('fa-chevron-down', expand);
      if (btn) btn.classList.toggle('fa-chevron-right', !expand);
    }
  });
}

// Setup sidebar resizer
function setupSidebarResizer(resizer) {
  const sidebar = document.getElementById('sidebar');
  let startX; let startWidth; let dragging = false;

  const onMouseMove = (e) => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    sidebar.style.width = `${Math.max(160, startWidth + dx)}px`;
  };

  const onMouseUp = () => {
    dragging = false;
    document.body.style.cursor = '';
    window.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('mouseup', onMouseUp);
  };

  resizer.addEventListener('mousedown', (e) => {
    dragging = true;
    startX = e.clientX;
    startWidth = parseInt(window.getComputedStyle(sidebar).width, 10);
    document.body.style.cursor = 'col-resize';
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  });
}

// Setup split resizer between editors
function setupSplitResizer() {
  const resizer = document.getElementById('split-resizer');
  const left = document.getElementById('input-pane');
  const right = document.getElementById('output-pane');
  if (!resizer || !left || !right) return;

  let dragging = false; let startX; let startLeftWidth;

  const onMouseMove = (e) => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    const parentWidth = resizer.parentElement.getBoundingClientRect().width;
    const newLeftPercent = ((startLeftWidth + dx) / parentWidth) * 100;
    left.style.flex = `0 0 ${newLeftPercent}%`;
    right.style.flex = `1 1 ${100 - newLeftPercent}%`;
  };

  const onMouseUp = () => {
    dragging = false;
    document.body.style.cursor = '';
    window.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('mouseup', onMouseUp);
  };

  resizer.addEventListener('mousedown', (e) => {
    dragging = true;
    startX = e.clientX;
    startLeftWidth = left.getBoundingClientRect().width;
    document.body.style.cursor = 'col-resize';
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  });
}

// Toggle sidebar visibility
function toggleSidebar() {
  console.log('toggleSidebar() called');
  const sidebar = document.getElementById('sidebar');
  if (!sidebar) {
    console.warn('sidebar element NOT FOUND');
    return;
  }
  const collapsed = sidebar.classList.toggle('collapsed');
  console.log('Sidebar collapsed:', collapsed, 'width:', window.getComputedStyle(sidebar).width);

  // Update aria-expanded on all toggle buttons
  const toggles = document.querySelectorAll('.toggle-sidebar');
  toggles.forEach((btn) => {
    try { btn.setAttribute('aria-expanded', (!collapsed).toString()); } catch (e) { /* ignore DOM update errors */ }
  });

  // Expose a deterministic data attribute for tests
  try { sidebar.setAttribute('data-collapsed', collapsed ? 'true' : 'false'); } catch (e) { /* ignore DOM update errors */ }
}

// Setup editor status updates
function attachEditorStatusListeners() {
  // editors are referenced by id when needed; avoid unused local variables

  function computeStats(text) {
    const lines = text.split('\n');
    const lineCount = lines.length;
    const charCount = text.length;
    const encoding = 'utf-8';
    const spaces = (text.match(/\t/g) || []).length ? 'tab' : 'spaces';
    return { lineCount, charCount, encoding, spaces };
  }

  function updateStatus(editorId) {
    const editor = document.getElementById(editorId);
    if (!editor) return;
    const textarea = editor.querySelector('textarea');
    if (!textarea) return;

    const _stats = computeStats(textarea.value || '');
    // cursor position (kept for potential future use)
    const _pos = textarea.selectionStart || 0;
    const _before = textarea.value.slice(0, _pos);
    const _line = _before.split('\n').length;
    const _col = _before.split('\n').pop().length + 1;

    void _stats; void _pos; void _line; void _col;
  }

  ['input-editor','output-editor'].forEach((editorId) => {
    const editor = document.getElementById(editorId);
    if (!editor) return;
    editor.addEventListener('input', () => updateStatus(editorId));
    editor.addEventListener('click', () => updateStatus(editorId));
    editor.addEventListener('keyup', () => updateStatus(editorId));
    // initial
    setTimeout(() => updateStatus(editorId), 200);
  });
}

// Attach sidebar toggle button (only for the sidebar toggle control)
// Attach click handler to all toggle buttons
document.addEventListener('click', (e) => {
  const toggle = e.target && (e.target.classList && e.target.classList.contains('toggle-sidebar') ? e.target : e.target.closest && e.target.closest('.toggle-sidebar'));
  if (toggle) {
    toggleSidebar();
  }
});

// Initialize resizers on DOM ready
window.addEventListener('load', () => {
  const split = document.getElementById('split-resizer');
  if (split) setupSplitResizer();
  const sidebarRes = document.getElementById('sidebar-resizer');
  if (sidebarRes) setupSidebarResizer(sidebarRes);
  attachEditorStatusListeners();
});
