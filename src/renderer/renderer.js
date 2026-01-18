// Main application entry point

// Initialize app when DOM is ready
document.addEventListener("DOMContentLoaded", async () => {
  try {
    console.log("Initializing Dev2lz...");

    // Initialize application state
    await appState.initialize();

    // Initialize UI components
    initializeSidebar();
    initializeCommandPalette();
    initializeToolArea();
    initializeStatusBar();

    // Setup event listeners
    setupGlobalEventListeners();

    console.log("Dev2lz initialized successfully");
  } catch (error) {
    console.error("Failed to initialize application:", error);
    showError("Failed to initialize application. Please restart.");
  }
});

// Initialize sidebar
function initializeSidebar() {
  const sidebar = document.getElementById("sidebar");
  if (!sidebar) return;

  // Render categories
  const categories = ["converter", "formatter", "generator"];
  const categoriesContainer = sidebar.querySelector(".categories");

  categories.forEach((category) => {
    const tools = appState.getToolsByCategory(category);
    if (tools.length === 0) return;

    const categorySection = document.createElement("div");
    categorySection.className = "category-section";
    categorySection.innerHTML = `
      <div class="category-header">
        <button class="toggle-category icon-btn" data-category="${category}" aria-expanded="true" title="Collapse/Expand">
          <svg class="chev" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6z"/></svg>
        </button>
        <h3 class="category-title">${capitalizeFirst(category)}s</h3>
      </div>
      <div class="tools-list" data-category="${category}"></div>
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

  item.querySelector(".tool-info").addEventListener("click", () => {
    selectTool(tool.id);
  });

  item.querySelector(".favorite-btn").addEventListener("click", async (e) => {
    e.stopPropagation();
    const btn = e.target.closest('.favorite-btn');
    const isFavorite = await appState.toggleFavorite(tool.id);
    if (btn) btn.classList.toggle("active", isFavorite);
    renderFavorites();
  });

  return item;
}

// Render favorites section
function renderFavorites() {
  const favoritesContainer = document.querySelector(".favorites-list");
  if (!favoritesContainer) return;

  favoritesContainer.innerHTML = "";

  if (appState.favorites.length === 0) {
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
  if (runBtn) {
    runBtn.onclick = () => runCurrentTool();
  }
  if (clearBtn) {
    clearBtn.onclick = () => clearEditors();
  }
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

  function updateStatusForTextarea(textarea, statusId) {
    if (!textarea) return;
    const statusEl = document.getElementById(statusId);
    if (!statusEl) return;

    const stats = computeStats(textarea.value || '');
    const pos = textarea.selectionStart || 0;
    const before = textarea.value.slice(0, pos);
    const line = before.split('\n').length;
    const col = before.split('\n').pop().length + 1;
    statusEl.innerHTML = `Lines: ${stats.lineCount} • Chars: ${stats.charCount} • Cursor: ${line},${col} • Indent: ${stats.spaces} • Encoding: ${stats.encoding}`;
  }

  const outputTextarea = document.getElementById('output-textarea');
  if (inputTextarea) {
    ['input','click','keyup','select'].forEach(evt => inputTextarea.addEventListener(evt, () => updateStatusForTextarea(inputTextarea,'input-status')));
    // initial
    setTimeout(() => updateStatusForTextarea(inputTextarea,'input-status'), 50);
  }
  if (outputTextarea) {
    ['input','click','keyup','select'].forEach(evt => outputTextarea.addEventListener(evt, () => updateStatusForTextarea(outputTextarea,'output-status')));
    setTimeout(() => updateStatusForTextarea(outputTextarea,'output-status'), 50);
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

// Initialize tool area
function initializeToolArea() {
  const toolArea = document.getElementById("tool-area");
  if (!toolArea) return;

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

// Initialize status bar
function initializeStatusBar() {
  const statusBar = document.getElementById("status-bar");
  if (!statusBar) return;

  statusBar.innerHTML = `
    <div class="status-left">
      <span id="status-message">Ready</span>
    </div>
    <div class="status-right">
      <button id="theme-toggle" class="icon-btn" title="Toggle theme">🌙</button>
      <button id="vscode-theme-toggle" class="icon-btn" title="Toggle VS Code theme">VS</button>
      <button id="settings-btn" class="icon-btn" title="Settings">⚙️</button>
    </div>
  `;

  // Theme toggle
  document.getElementById("theme-toggle").addEventListener("click", () => {
    const newTheme = appState.theme === "dark" ? "light" : "dark";
    appState.setTheme(newTheme);
    updateThemeIcon();
  });

  // VS Code palette toggle
  const vsBtn = document.getElementById('vscode-theme-toggle');
  if (vsBtn) {
    vsBtn.addEventListener('click', () => toggleVSCodeTheme());
  }

  updateThemeIcon();
  // Apply saved VS Code palette if present
  applySavedVSCodeTheme();
}

// Update theme icon
function updateThemeIcon() {
  const btn = document.getElementById("theme-toggle");
  if (!btn) return;

  btn.textContent = appState.theme === "dark" ? "☀️" : "🌙";
}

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

  window.electronAPI.onUpdateDownloaded((info) => {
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
  const sidebar = document.getElementById('sidebar');
  if (!sidebar) return;
  const isHidden = sidebar.style.display === 'none';
  sidebar.style.display = isHidden ? 'flex' : 'none';
  // adjust hidden button position
  const hideBtn = document.getElementById('hide-sidebar');
  if (hideBtn) hideBtn.style.left = isHidden ? '280px' : '0px';
}

// Setup editor status updates
function attachEditorStatusListeners() {
  const inputEditor = document.getElementById('input-editor');
  const outputEditor = document.getElementById('output-editor');

  function computeStats(text) {
    const lines = text.split('\n');
    const lineCount = lines.length;
    const charCount = text.length;
    const encoding = 'utf-8';
    const spaces = (text.match(/\t/g) || []).length ? 'tab' : 'spaces';
    return { lineCount, charCount, encoding, spaces };
  }

  function updateStatus(editorId, statusId) {
    const editor = document.getElementById(editorId);
    const status = document.getElementById(statusId);
    if (!editor || !status) return;
    const textarea = editor.querySelector('textarea');
    if (!textarea) return;

    const stats = computeStats(textarea.value || '');
    // cursor position
    const pos = textarea.selectionStart || 0;
    const before = textarea.value.slice(0, pos);
    const line = before.split('\n').length;
    const col = before.split('\n').pop().length + 1;

    status.innerHTML = `Lines: ${stats.lineCount} • Chars: ${stats.charCount} • Cursor: ${line},${col} • Indent: ${stats.spaces} • Encoding: ${stats.encoding}`;
  }

  [ ['input-editor','input-status'], ['output-editor','output-status'] ].forEach(([editorId,statusId]) => {
    const editor = document.getElementById(editorId);
    if (!editor) return;
    editor.addEventListener('input', () => updateStatus(editorId,statusId));
    editor.addEventListener('click', () => updateStatus(editorId,statusId));
    editor.addEventListener('keyup', () => updateStatus(editorId,statusId));
    // initial
    setTimeout(() => updateStatus(editorId,statusId), 200);
  });
}

// Attach sidebar toggle button (only for the sidebar toggle control)
document.addEventListener('click', (e) => {
  if (e.target && (e.target.id === 'toggle-sidebar' || (e.target.closest && e.target.closest('#toggle-sidebar')))) {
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
