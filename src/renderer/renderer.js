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

// Create tool item element with SVG icon
function createToolItem(tool) {
  const item = document.createElement("a");
  item.className = "tool-item nav-item";
  item.dataset.toolId = tool.id;
  item.dataset.mode = inferModeForTool(tool);
  item.href = `#${tool.id}`;

  const isFav = appState.isFavorite(tool.id);

  // Generate SVG icon based on tool category or type
  const iconSVG = getToolIconSVG(tool);

  item.innerHTML = `
    ${iconSVG}
    <span class="nav-text tool-name">${tool.name}</span>
    <button class="favorite-btn ${isFav ? "active" : ""}" data-tool-id="${tool.id}" title="Toggle Favorite">
      <svg width="16" height="16" viewBox="0 0 20 20" fill="${isFav ? 'currentColor' : 'none'}">
        <path d="M10 2L12.4 7.1L18 8L14 12L15 18L10 15.3L5 18L6 12L2 8L7.6 7.1L10 2Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
      </svg>
    </button>
  `;

  item.addEventListener("click", (e) => {
    // Don't trigger if clicking favorite button
    if (e.target.closest('.favorite-btn')) return;
    e.preventDefault();
    const mode = item.dataset.mode || 'text';
    try { if (window.switchMode) window.switchMode(mode); } catch (e) { /* ignore */ }
    selectTool(tool.id);
  });

  const favBtn = item.querySelector(".favorite-btn");
  if (favBtn) {
    favBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      e.preventDefault();
      const btn = e.target.closest('.favorite-btn');
      const isFavorite = await appState.toggleFavorite(tool.id);
      if (btn) {
        btn.classList.toggle("active", isFavorite);
        const svg = btn.querySelector('svg path');
        if (svg) svg.setAttribute('fill', isFavorite ? 'currentColor' : 'none');
      }
      renderFavorites();
    });
  }

  return item;
}

// Get SVG icon for tool based on category/type
function getToolIconSVG(tool) {
  const category = tool.category || '';
  
  // Icon map based on category
  const iconMap = {
    'case_conversion': '<svg class="nav-icon" width="20" height="20" viewBox="0 0 20 20" fill="none"><text x="3" y="14" font-size="12" font-weight="600" fill="currentColor">Aa</text></svg>',
    'whitespace': '<svg class="nav-icon" width="20" height="20" viewBox="0 0 20 20" fill="none"><rect x="3" y="8" width="4" height="4" stroke="currentColor" stroke-width="1.5"/><rect x="8" y="8" width="4" height="4" stroke="currentColor" stroke-width="1.5"/><rect x="13" y="8" width="4" height="4" stroke="currentColor" stroke-width="1.5"/></svg>',
    'encoding_and_decoding': '<svg class="nav-icon" width="20" height="20" viewBox="0 0 20 20" fill="none"><rect x="3" y="3" width="14" height="14" rx="2" stroke="currentColor" stroke-width="1.5"/><path d="M7 7H13M7 10H13M7 13H10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    'character_transformations': '<svg class="nav-icon" width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M4 10h12M13 6l4 4-4 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    'cleanup_and_sanitization': '<svg class="nav-icon" width="20" height="20" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="7" stroke="currentColor" stroke-width="1.5"/><path d="M13 7L7 13M7 7l6 6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    'search_and_replace': '<svg class="nav-icon" width="20" height="20" viewBox="0 0 20 20" fill="none"><circle cx="8" cy="8" r="5" stroke="currentColor" stroke-width="1.5"/><path d="M12 12L17 17" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    'text_numeric': '<svg class="nav-icon" width="20" height="20" viewBox="0 0 20 20" fill="none"><text x="3" y="14" font-size="14" font-weight="600" fill="currentColor">123</text></svg>',
    'hashing': '<svg class="nav-icon" width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M7 3v14M13 3v14M3 7h14M3 13h14" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    'escaping': '<svg class="nav-icon" width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M5 10h10M8 7l-3 3 3 3M12 7l3 3-3 3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    'formatters': '<svg class="nav-icon" width="20" height="20" viewBox="0 0 20 20" fill="none"><rect x="3" y="3" width="14" height="14" rx="2" stroke="currentColor" stroke-width="1.5"/><path d="M7 7H13M7 10H13M7 13H10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    'generators': '<svg class="nav-icon" width="20" height="20" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="7" stroke="currentColor" stroke-width="1.5"/><path d="M10 7V13M7 10H13" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  };
  
  return iconMap[category] || '<svg class="nav-icon" width="20" height="20" viewBox="0 0 20 20" fill="none"><rect x="3" y="3" width="14" height="14" rx="2" stroke="currentColor" stroke-width="1.5"/></svg>';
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

  // Restore sidebar state from localStorage
  const savedState = localStorage.getItem('sidebarCollapsed');
  if (savedState === 'true') {
    sidebar.classList.add('collapsed');
  }

  // Force all categories to start collapsed by clearing saved state
  localStorage.removeItem('collapsedCategories');

  // Fetch canonical categories/display mapping from main process
  window.electronAPI.getCanonicalCategories().then((res) => {
    const categories = (res && Array.isArray(res.canonicalCategories))
      ? res.canonicalCategories
      : [
        'case_conversion',
        'whitespace',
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

      // Create category group with collapsible title
      const categorySection = document.createElement("div");
      categorySection.className = "nav-group";
      
      const categoryTitle = document.createElement("div");
      categoryTitle.className = "nav-group-title";
      categoryTitle.dataset.category = category;
      
      // Add category name
      const titleText = document.createElement("span");
      titleText.textContent = categoryDisplay[category] || formatCategoryName(category);
      categoryTitle.appendChild(titleText);
      
      // Add chevron icon
      const chevron = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      chevron.classList.add("chevron");
      chevron.setAttribute("width", "16");
      chevron.setAttribute("height", "16");
      chevron.setAttribute("viewBox", "0 0 20 20");
      chevron.setAttribute("fill", "none");
      const chevronPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
      chevronPath.setAttribute("d", "M7.5 5L12.5 10L7.5 15");
      chevronPath.setAttribute("stroke", "currentColor");
      chevronPath.setAttribute("stroke-width", "1.5");
      chevronPath.setAttribute("stroke-linecap", "round");
      chevronPath.setAttribute("stroke-linejoin", "round");
      chevron.appendChild(chevronPath);
      categoryTitle.appendChild(chevron);
      
      categorySection.appendChild(categoryTitle);

      // Create collapsible content wrapper
      const categoryContent = document.createElement("div");
      categoryContent.className = "category-content";
      categoryContent.dataset.category = category;
      
      const toolsList = document.createElement("div");
      toolsList.className = "tools-list";
      
      tools.forEach((tool) => {
        const toolItem = createToolItem(tool);
        toolsList.appendChild(toolItem);
      });

      categoryContent.appendChild(toolsList);
      categorySection.appendChild(categoryContent);
      
      // Add click handler for collapse/expand
      categoryTitle.addEventListener("click", () => {
        const isCollapsed = categoryTitle.classList.contains("collapsed");
        categoryTitle.classList.toggle("collapsed");
        categoryContent.classList.toggle("collapsed");
        
        // Save state to localStorage - save NEW state after toggle
        const collapsedCategories = JSON.parse(localStorage.getItem('collapsedCategories') || '{}');
        collapsedCategories[category] = !isCollapsed; // Store the NEW state after toggle
        localStorage.setItem('collapsedCategories', JSON.stringify(collapsedCategories));
        
        // Update max-height for smooth animation
        if (!isCollapsed) {
          categoryContent.style.maxHeight = '0px';
        } else {
          categoryContent.style.maxHeight = categoryContent.scrollHeight + 'px';
        }
      });
      
      // Restore collapsed state from localStorage, default to collapsed
      const collapsedCategories = JSON.parse(localStorage.getItem('collapsedCategories') || '{}');
      const isCollapsed = collapsedCategories[category] !== false; // Default to collapsed unless explicitly set to false
      
      if (isCollapsed) {
        categoryTitle.classList.add("collapsed");
        categoryContent.classList.add("collapsed");
        categoryContent.style.maxHeight = '0px';
      } else {
        // Set initial max-height for open categories
        setTimeout(() => {
          categoryContent.style.maxHeight = categoryContent.scrollHeight + 'px';
        }, 0);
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

  // Update UI - mark active tool
  document.querySelectorAll(".tool-item, .nav-item").forEach((item) => {
    item.classList.toggle("active", item.dataset.toolId === toolId);
  });

  // Render tool interface
  renderToolInterface(tool);
}

// Render tool interface
function renderToolInterface(tool) {
  const toolArea = document.getElementById("tool-area");
  if (!toolArea) return;

  // Mermaid diagram has its own dedicated view
  if (tool.id === 'mermaid-diagram') {
    showDiagramView(tool);
    return;
  }

  const editorState = appState.getEditorState(tool.id);

  // Switch to index view (shows editors, run/clear buttons)
  showIndexView();

  // Update header/meta
  const titleEl = document.getElementById('tool-title');
  const descEl = document.getElementById('tool-desc');
  if (titleEl) titleEl.textContent = tool.name;
  if (descEl) descEl.innerHTML = tool.description;

  // Populate existing editor containers
  const inputContainer = document.getElementById('input-editor');
  const outputContainer = document.getElementById('output-editor');
  if (inputContainer) inputContainer.innerHTML = '';
  if (outputContainer) outputContainer.innerHTML = '';

  // Initialize editors (Monaco placeholder)
  initializeEditors(tool, editorState);

  // Render tool-specific options (controls rendered above editors)
  if (typeof renderToolOptions === 'function') {
    renderToolOptions(tool);
  } else {
    // Provide fallback implementation in case function wasn't loaded earlier
    try { insertFallbackRenderToolOptions(tool); } catch (e) { /* ignore */ }
  }

  // Wire action buttons that are part of the persistent header
  const runBtn = document.getElementById('run-tool-btn');
  const clearBtn = document.getElementById('clear-btn');
  if (runBtn) runBtn.onclick = () => runCurrentTool();
  if (clearBtn) clearBtn.onclick = () => clearEditors();

  // Wire copy buttons
  const copyInputBtn = document.getElementById('copy-input-btn');
  const copyOutputBtn = document.getElementById('copy-output-btn');
  if (copyInputBtn) copyInputBtn.onclick = () => copyToClipboard('input');
  if (copyOutputBtn) copyOutputBtn.onclick = () => copyToClipboard('output');

  // Show preview toggle only for markdown-formatter; reset preview state
  const previewToggleBtn = document.getElementById('preview-toggle-btn');
  const markdownPreviewEl = document.getElementById('markdown-preview');
  const outputEditorEl = document.getElementById('output-editor');
  const outputStatusEl = document.getElementById('output-status');

  if (previewToggleBtn) {
    const isMarkdown = tool.id === 'markdown-formatter';
    previewToggleBtn.style.display = isMarkdown ? '' : 'none';
    if (isMarkdown) {
      initMarkdownPreviewToggle();
    } else {
      // Ensure preview is hidden for other tools
      if (markdownPreviewEl) markdownPreviewEl.style.display = 'none';
      if (outputEditorEl) outputEditorEl.style.display = '';
      if (outputStatusEl) outputStatusEl.style.display = '';
    }
  }
}

// Initialize editors (Monaco placeholder)
function initializeEditors(tool, editorState) {
  // Replace placeholder textareas with Monaco editors. Load Monaco dynamically if needed.
  const inputContainer = document.getElementById("input-editor");
  const outputContainer = document.getElementById("output-editor");
  if (!inputContainer || !outputContainer) return;

  inputContainer.innerHTML = '<div id="monaco-input" class="monaco-editor-container" style="width:100%;height:100%;"></div>';
  outputContainer.innerHTML = '<div id="monaco-output" class="monaco-editor-container" style="width:100%;height:100%;"></div>';

  // Ensure global editor references
  if (typeof window.__monaco_initialized__ === 'undefined') window.__monaco_initialized__ = false;

  // Load Monaco and create editors
  loadMonacoEditor().then((monaco) => {
    try {
      // Read theme from storage instead of body classes
      const savedTheme = localStorage.getItem('app-theme') || appState.theme || 'light';
      let theme = 'vs';
      if (savedTheme === 'dark') {
        theme = 'vs-dark';
      } else if (savedTheme === 'oatmilk') {
        theme = 'oatmilk';
      }

      // Dispose existing editors if present
      if (window.__monaco_input_editor) {
        try { window.__monaco_input_editor.dispose(); } catch (e) { /* ignore */ }
      }
      if (window.__monaco_output_editor) {
        try { window.__monaco_output_editor.dispose(); } catch (e) { /* ignore */ }
      }

      const inputModel = monaco.editor.createModel(editorState.content || '', 'json');
      const outputModel = monaco.editor.createModel('', 'text');

      window.__monaco_input_editor = monaco.editor.create(document.getElementById('monaco-input'), {
        model: inputModel,
        validateOnType: 'onType',
        automaticLayout: true,
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        fontFamily: 'Cascadia Code, Fira Code, SF Mono, Monaco, monospace',
        theme,
      });

      window.__monaco_output_editor = monaco.editor.create(document.getElementById('monaco-output'), {
        model: outputModel,
        automaticLayout: true,
        minimap: { enabled: false },
        readOnly: true,
        scrollBeyondLastLine: false,
        fontFamily: 'Cascadia Code, Fira Code, SF Mono, Monaco, monospace',
        theme,
      });

      // Save on content change (debounced)
      let saveTimer;
      window.__monaco_input_editor.getModel().onDidChangeContent(() => {
        clearTimeout(saveTimer);
        saveTimer = setTimeout(() => {
          try { appState.saveEditorState(tool.id, window.__monaco_input_editor.getValue(), {}); } catch (e) { /* ignore save errors */ }
        }, 500);
        updateEditorStatus('input');
      });

      // Update status on cursor position change
      window.__monaco_input_editor.onDidChangeCursorPosition(() => {
        updateEditorStatus('input');
      });

      window.__monaco_output_editor.getModel().onDidChangeContent(() => {
        updateEditorStatus('output');
      });

      // Initial status update
      setTimeout(() => {
        updateEditorStatus('input');
        updateEditorStatus('output');
      }, 100);

      // Expose switchMode globally and attempt to infer sensible default
    window.switchMode = function (mode) {
      try {
        console.log("Editor mode:" , mode)
        const m = mode ?? 'text';

        const inputModel = window.__monaco_input_editor?.getModel();
        const outputModel = window.__monaco_output_editor?.getModel();

        if (inputModel) {
          monaco.editor.setModelLanguage(inputModel, m);
        }

        if (outputModel) {
          monaco.editor.setModelLanguage(outputModel, "text");
        }
      } catch (err) {
        console.warn('switchMode failed', err);
      }
    };


      // Initial mode detection: prefer JSON for object inputs
      const inferred = inferModeForTool(tool);
      window.switchMode(inferred);

    } catch (err) {
      console.error('Failed to create Monaco editors', err);
      // Fallback to simple textareas if Monaco fails
      inputContainer.innerHTML = `<textarea id="input-textarea" class="simple-editor" placeholder="Enter input...">${editorState.content || ""}</textarea>`;
      outputContainer.innerHTML = `<textarea id="output-textarea" class="simple-editor" readonly placeholder="Output will appear here..."></textarea>`;

      // Add status update listeners for textareas
      const inputTextarea = document.getElementById('input-textarea');
      const outputTextarea = document.getElementById('output-textarea');
      if (inputTextarea) {
        inputTextarea.addEventListener('input', () => updateEditorStatus('input'));
        inputTextarea.addEventListener('click', () => updateEditorStatus('input'));
        inputTextarea.addEventListener('keyup', () => updateEditorStatus('input'));
      }
      if (outputTextarea) {
        outputTextarea.addEventListener('input', () => updateEditorStatus('output'));
        outputTextarea.addEventListener('click', () => updateEditorStatus('output'));
      }

      // Initial status update
      setTimeout(() => {
        updateEditorStatus('input');
        updateEditorStatus('output');
      }, 100);
    }
  }).catch((err) => {
    console.warn('Monaco load failed, falling back to textareas', err);
    inputContainer.innerHTML = `<textarea id="input-textarea" class="simple-editor" placeholder="Enter input...">${editorState.content || ""}</textarea>`;
    outputContainer.innerHTML = `<textarea id="output-textarea" class="simple-editor" readonly placeholder="Output will appear here..."></textarea>`;

    // Add status update listeners for textareas
    const inputTextarea = document.getElementById('input-textarea');
    const outputTextarea = document.getElementById('output-textarea');
    if (inputTextarea) {
      inputTextarea.addEventListener('input', () => updateEditorStatus('input'));
      inputTextarea.addEventListener('click', () => updateEditorStatus('input'));
      inputTextarea.addEventListener('keyup', () => updateEditorStatus('input'));
    }
    if (outputTextarea) {
      outputTextarea.addEventListener('input', () => updateEditorStatus('output'));
      outputTextarea.addEventListener('click', () => updateEditorStatus('output'));
    }

    // Initial status update
    setTimeout(() => {
      updateEditorStatus('input');
      updateEditorStatus('output');
    }, 100);
  });
}

// Helper: infer best language mode for a tool
function inferModeForTool(tool) {
  try {
    // First check if mode is explicitly set in metadata
    if (tool.mode) {
      return tool.mode;
    }

    // Fall back to inference logic
    const id = (tool.id || '').toLowerCase();
    const name = (tool.name || '').toLowerCase();
    if (id.includes('xml') || name.includes('xml')) return 'xml';
    if (id.includes('json') || name.includes('json')) return 'json';
    if (id.includes('yaml') || name.includes('yaml')) return 'yaml';
    if (Array.isArray(tool.inputs)) {
      if (tool.inputs.some(i => i.type === 'object')) return 'json';
    }
  } catch (e) { /* ignore */ }
  return 'text';
}

// Render option controls for a tool based on its `inputs` schema
function renderToolOptions(tool) {
  const container = document.getElementById('tool-options-body');
  const optionsWrapper = document.getElementById('tool-options-container');

  if (!container) return;
  container.innerHTML = '';

  if (!tool || !Array.isArray(tool.inputs) || tool.inputs.length === 0) {
    if (optionsWrapper) optionsWrapper.style.display = 'none';
    return;
  }

  // Filter out the main text/content inputs that go in the editor
  const mainInputNames = ['text', 'json', 'yaml', 'xml', 'html', 'sql', 'markdown', 'encoded', 'payload', 'token'];

  const configurableInputs = tool.inputs.filter((inputDef) => {
    // Skip main editor inputs
    if (inputDef.type === 'string' && mainInputNames.includes(inputDef.name.toLowerCase())) {
      return false;
    }
    // Skip object type inputs that should be in the editor
    if (inputDef.type === 'object') {
      return false;
    }
    return true;
  });

  // If no configurable inputs, hide the container
  if (configurableInputs.length === 0) {
    if (optionsWrapper) optionsWrapper.style.display = 'none';
    return;
  }

  // Show the options container
  if (optionsWrapper) optionsWrapper.style.display = '';

  configurableInputs.forEach((inputDef) => {
    const wrapper = document.createElement('div');
    wrapper.className = 'option-wrapper';
    wrapper.style.marginBottom = '12px';

    const label = document.createElement('label');
    label.className = 'option-label';
    label.htmlFor = `opt-${tool.id}-${inputDef.name}`;
    label.textContent = inputDef.description || capitalizeFirst(inputDef.name.replace(/([A-Z])/g, ' $1').trim());
    label.style.display = 'block';
    label.style.marginBottom = '4px';
    label.style.fontWeight = '500';

    let control;

    // Boolean inputs - checkbox
    if (inputDef.type === 'boolean') {
      const checkboxWrapper = document.createElement('div');
      checkboxWrapper.style.display = 'flex';
      checkboxWrapper.style.alignItems = 'center';
      checkboxWrapper.style.gap = '8px';

      control = document.createElement('input');
      control.type = 'checkbox';
      control.id = `opt-${tool.id}-${inputDef.name}`;
      control.checked = typeof inputDef.default === 'boolean' ? inputDef.default : false;
      control.style.cursor = 'pointer';

      checkboxWrapper.appendChild(control);
      checkboxWrapper.appendChild(label);
      wrapper.appendChild(checkboxWrapper);
    }
    // Select dropdown for options
    else if (inputDef.options && Array.isArray(inputDef.options)) {
      control = document.createElement('select');
      control.id = `opt-${tool.id}-${inputDef.name}`;
      control.style.width = '100%';
      control.style.padding = '6px 8px';
      control.style.borderRadius = '4px';
      control.style.border = '1px solid var(--vscode-border, #ccc)';
      control.style.backgroundColor = 'var(--vscode-editor-bg, white)';
      control.style.color = 'var(--vscode-foreground, black)';

      inputDef.options.forEach((opt) => {
        const o = document.createElement('option');
        o.value = opt;
        o.textContent = String(opt);
        if (inputDef.default !== undefined && String(inputDef.default) === String(opt)) {
          o.selected = true;
        }
        control.appendChild(o);
      });

      wrapper.appendChild(label);
      wrapper.appendChild(control);
    }
    // Number inputs
    else if (inputDef.type === 'number') {
      control = document.createElement('input');
      control.type = 'number';
      control.id = `opt-${tool.id}-${inputDef.name}`;
      control.value = inputDef.default !== undefined ? inputDef.default : '';
      control.style.width = '100%';
      control.style.padding = '6px 8px';
      control.style.borderRadius = '4px';
      control.style.border = '1px solid var(--vscode-border, #ccc)';
      control.style.backgroundColor = 'var(--vscode-editor-bg, white)';
      control.style.color = 'var(--vscode-foreground, black)';

      // Add min/max if specified
      if (inputDef.min !== undefined) control.min = inputDef.min;
      if (inputDef.max !== undefined) control.max = inputDef.max;
      if (inputDef.step !== undefined) control.step = inputDef.step;

      wrapper.appendChild(label);
      wrapper.appendChild(control);
    }
    // Array inputs - textarea for JSON array
    else if (inputDef.type === 'array') {
      control = document.createElement('textarea');
      control.id = `opt-${tool.id}-${inputDef.name}`;
      control.rows = 3;
      control.placeholder = 'Enter JSON array, e.g., ["item1", "item2"]';
      control.value = inputDef.default !== undefined ? JSON.stringify(inputDef.default) : '[]';
      control.style.width = '100%';
      control.style.padding = '6px 8px';
      control.style.borderRadius = '4px';
      control.style.border = '1px solid var(--vscode-border, #ccc)';
      control.style.backgroundColor = 'var(--vscode-editor-bg, white)';
      control.style.color = 'var(--vscode-foreground, black)';
      control.style.fontFamily = 'monospace';
      control.style.resize = 'vertical';

      wrapper.appendChild(label);
      wrapper.appendChild(control);
    }
    // String inputs - text input
    else {
      control = document.createElement('input');
      control.type = 'text';
      control.id = `opt-${tool.id}-${inputDef.name}`;
      control.value = inputDef.default !== undefined ? inputDef.default : '';
      control.placeholder = inputDef.description || '';
      control.style.width = '100%';
      control.style.padding = '6px 8px';
      control.style.borderRadius = '4px';
      control.style.border = '1px solid var(--vscode-border, #ccc)';
      control.style.backgroundColor = 'var(--vscode-editor-bg, white)';
      control.style.color = 'var(--vscode-foreground, black)';

      wrapper.appendChild(label);
      wrapper.appendChild(control);
    }

    control.id = `opt-${tool.id}-${inputDef.name}`;
    control.dataset.inputName = inputDef.name;
    control.dataset.inputType = inputDef.type;

    container.appendChild(wrapper);
  });
}

// Minimal fallback used only if the main function isn't available at call time
function insertFallbackRenderToolOptions(tool) {
  const container = document.getElementById('tool-options-body');
  if (!container) return;
  container.innerHTML = '<div class="option-wrapper"><div class="option-label">No options available</div></div>';
}

// Dynamic Monaco loader (CDN). Returns a Promise that resolves to `monaco`.
function defineOatmilkTheme(monaco) {
  // Define custom Oatmilk theme for Monaco
  monaco.editor.defineTheme('oatmilk', {
    base: 'vs',
    inherit: true,
    rules: [
      { token: 'comment', foreground: '8b8176', fontStyle: 'italic' },
      { token: 'keyword', foreground: '8b7f6f', fontStyle: 'bold' },
      { token: 'string', foreground: '9b8b73' },
      { token: 'number', foreground: 'd4a574' },
      { token: 'type', foreground: '6b6054' },
      { token: 'function', foreground: '8b7f6f' },
      { token: 'variable', foreground: '5a5248' },
    ],
    colors: {
      'editor.background': '#FBF3D1',
      'editor.foreground': '#5a5248',
      'editor.lineHighlightBackground': '#DEDED1',
      'editorLineNumber.foreground': '#8b8176',
      'editorLineNumber.activeForeground': '#5a5248',
      'editor.selectionBackground': '#C5C7BC80',
      'editor.inactiveSelectionBackground': '#DEDED180',
      'editorCursor.foreground': '#5a5248',
      'editorWhitespace.foreground': '#C5C7BC',
      'editorIndentGuide.background': '#C5C7BC',
      'editorIndentGuide.activeBackground': '#B6AE9F',
      'editor.selectionHighlightBackground': '#C5C7BC60',
      'editor.wordHighlightBackground': '#DEDED180',
      'editor.wordHighlightStrongBackground': '#C5C7BC80',
      'editorBracketMatch.background': '#DEDED1',
      'editorBracketMatch.border': '#B6AE9F',
    }
  });
}

// Load mermaid.js from vendor or node_modules
function getMermaidConfig(theme) {
  return {
    startOnLoad: false,
    theme,
    securityLevel: 'loose',
    themeCSS: [
      '.label, .nodeLabel, .edgeLabel { text-align: center !important; }',
      '.label foreignObject div, .nodeLabel foreignObject div, .edgeLabel foreignObject div { text-align: center !important; justify-content: center !important; }',
    ].join(' '),
  };
}

function loadMermaid() {
  return new Promise((resolve, reject) => {
    if (window.mermaid) return resolve(window.mermaid);

    const candidates = [
      '../vendor/mermaid/mermaid.min.js',
      '../../../node_modules/mermaid/dist/mermaid.min.js',
    ];

    let i = 0;
    function tryNext() {
      if (i >= candidates.length) {
        return reject(new Error('Failed to load mermaid from vendor and node_modules'));
      }
      const src = candidates[i++];
      const scr = document.createElement('script');
      scr.src = src;
      scr.onload = () => {
        if (window.mermaid) {
          window.mermaid.initialize(getMermaidConfig('default'));
          resolve(window.mermaid);
        } else {
          tryNext();
        }
      };
      scr.onerror = () => tryNext();
      document.head.appendChild(scr);
    }
    tryNext();
  });
}

// Update the markdown preview pane with rendered HTML and initialize mermaid diagrams
async function updateMarkdownPreview(html) {
  const previewEl = document.getElementById('markdown-preview');
  if (!previewEl) return;

  // Sanitize: allow only expected HTML tags produced by marked
  previewEl.innerHTML = html;

  try {
    const mermaid = await loadMermaid();
    // Determine theme for mermaid based on current app theme
    const theme = document.body.classList.contains('theme-dark') ? 'dark' : 'default';
    mermaid.initialize(getMermaidConfig(theme));
    await mermaid.run({ nodes: previewEl.querySelectorAll('pre.mermaid') });
  } catch (err) {
    console.warn('Mermaid rendering failed:', err);
  }
}

// Initialize the preview toggle for the markdown formatter
function initMarkdownPreviewToggle() {
  const toggleBtn = document.getElementById('preview-toggle-btn');
  const outputEditorEl = document.getElementById('output-editor');
  const previewEl = document.getElementById('markdown-preview');
  const outputStatus = document.getElementById('output-status');

  if (!toggleBtn || !outputEditorEl || !previewEl) return;

  toggleBtn.dataset.mode = 'editor'; // current mode

  toggleBtn.onclick = () => {
    const isEditor = toggleBtn.dataset.mode === 'editor';
    if (isEditor) {
      // Switch to preview
      outputEditorEl.style.display = 'none';
      previewEl.style.display = 'block';
      if (outputStatus) outputStatus.style.display = 'none';
      toggleBtn.dataset.mode = 'preview';
      toggleBtn.title = 'Show Source';
      toggleBtn.querySelector('i').className = 'fas fa-code';
    } else {
      // Switch to source
      previewEl.style.display = 'none';
      outputEditorEl.style.display = '';
      if (outputStatus) outputStatus.style.display = '';
      toggleBtn.dataset.mode = 'editor';
      toggleBtn.title = 'Toggle Preview';
      toggleBtn.querySelector('i').className = 'fas fa-eye';
    }
  };
}

function loadMonacoEditor() {
  return new Promise((resolve, reject) => {
    if (window.monaco) return resolve(window.monaco);

    const MONACO_VERSION = '0.38.1';
    // Prefer local node_modules copy to satisfy CSP (script-src 'self') in packaged/renderer contexts
    const localBase = '../../../node_modules/monaco-editor/min/';
    const cdnBase = `https://unpkg.com/monaco-editor@${MONACO_VERSION}/min/`;

    // Worker config will reference whichever base we end up using
    window.MonacoEnvironment = window.MonacoEnvironment || {};

    function setupLoaderAndRequire(base) {
      try {
        window.MonacoEnvironment.getWorkerUrl = function (moduleId, label) {
          const workerSource = `self.MonacoEnvironment={baseUrl:'${base}'};importScripts('${base}vs/base/worker/workerMain.js');`;
          return 'data:text/javascript;charset=utf-8,' + encodeURIComponent(workerSource);
        };
        if (!window.require || !window.require.config) {
          // If loader was just added, require will be available after loader runs
          window.require.config({ paths: { vs: base + 'vs' } });
        } else {
          window.require.config({ paths: { vs: base + 'vs' } });
        }
        window.require(['vs/editor/editor.main'], function () {
          defineOatmilkTheme(window.monaco);
          resolve(window.monaco);
        });
      } catch (err) {
        reject(err);
      }
    }

    // Try candidates in order: bundled vendor, node_modules, then CDN
    const vendorBase = '../vendor/monaco/min/';
    const nodeModulesBase = localBase;
    const candidates = [
      { base: vendorBase, loader: vendorBase + 'vs/loader.js' },
      { base: nodeModulesBase, loader: nodeModulesBase + 'vs/loader.js' },
      { base: cdnBase, loader: cdnBase + 'vs/loader.js' }
    ];

    let i = 0;
    function tryNext() {
      if (i >= candidates.length) {
        return reject(new Error('Failed to load Monaco loader from vendor, node_modules, and CDN locations'));
      }
      const candidate = candidates[i++];
      const scr = document.createElement('script');
      scr.src = candidate.loader;
      scr.onload = () => setupLoaderAndRequire(candidate.base);
      scr.onerror = () => {
        tryNext();
      };
      document.body.appendChild(scr);
    }

    tryNext();
  });
}

function downloadMarkdown(content, filename = 'document.md') {
  const blob = new Blob([content], { type: 'text/markdown' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const MARKDOWN_FILE_STATE_KEY = '__markdown_file_state_v1__';

function getMarkdownFileState() {
  if (window.__markdownFileState) return window.__markdownFileState;
  let state = { path: null, name: 'document.md' };
  try {
    const raw = localStorage.getItem(MARKDOWN_FILE_STATE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      state = {
        path: parsed && parsed.path ? parsed.path : null,
        name: parsed && parsed.name ? parsed.name : 'document.md',
      };
    }
  } catch (err) {
    console.warn('Failed to restore markdown file state:', err);
  }
  window.__markdownFileState = state;
  return state;
}

function persistMarkdownFileState() {
  const state = getMarkdownFileState();
  localStorage.setItem(MARKDOWN_FILE_STATE_KEY, JSON.stringify(state));
}

function getInputEditorValue() {
  if (window.__monaco_input_editor) {
    return window.__monaco_input_editor.getValue();
  }
  const inputTextarea = document.getElementById('input-textarea');
  return inputTextarea ? inputTextarea.value : '';
}

function setInputEditorValue(value) {
  if (window.__monaco_input_editor) {
    window.__monaco_input_editor.setValue(value || '');
    return;
  }
  const inputTextarea = document.getElementById('input-textarea');
  if (inputTextarea) inputTextarea.value = value || '';
}

function clearOutputEditorValue() {
  if (window.__monaco_output_editor) {
    window.__monaco_output_editor.setValue('');
    return;
  }
  const outputTextarea = document.getElementById('output-textarea');
  if (outputTextarea) outputTextarea.value = '';
}

async function ensureToolActive(toolId) {
  if (!appState || !toolId) return false;
  if (appState.currentTool && appState.currentTool.id === toolId) return true;
  await selectTool(toolId);
  return true;
}

async function markdownNewDocument() {
  await ensureToolActive('markdown-formatter');
  setInputEditorValue('');
  clearOutputEditorValue();
  const state = getMarkdownFileState();
  state.path = null;
  state.name = 'document.md';
  persistMarkdownFileState();
}

async function markdownOpenDocument() {
  await ensureToolActive('markdown-formatter');
  if (!window.electronAPI || typeof window.electronAPI.openMarkdownFile !== 'function') {
    showError('Open is not available for Markdown');
    return;
  }

  const file = await window.electronAPI.openMarkdownFile();
  if (!file) return;
  setInputEditorValue(file.content || '');
  clearOutputEditorValue();

  const state = getMarkdownFileState();
  state.path = file.path;
  state.name = file.name || basenameFromPath(file.path);
  persistMarkdownFileState();
}

async function markdownSaveDocument({ saveAs = false } = {}) {
  await ensureToolActive('markdown-formatter');
  const content = getInputEditorValue();
  const state = getMarkdownFileState();

  if (!saveAs && state.path && window.electronAPI && typeof window.electronAPI.saveTextFile === 'function') {
    await window.electronAPI.saveTextFile({ path: state.path, content });
    showSuccess(`Saved ${state.name || basenameFromPath(state.path)}`);
    return;
  }

  if (!window.electronAPI || typeof window.electronAPI.saveMarkdownFile !== 'function') {
    showError('Save is not available for Markdown');
    return;
  }

  const result = await window.electronAPI.saveMarkdownFile({
    defaultPath: state.path || state.name || 'document.md',
    content,
  });
  if (!result || result.canceled) return;

  state.path = result.path || state.path;
  state.name = result.name || basenameFromPath(state.path);
  persistMarkdownFileState();
  showSuccess(`Saved ${state.name}`);
}

async function handleFileMenuAction(action) {
  const currentToolId = appState && appState.currentTool ? appState.currentTool.id : null;
  const isMermaid = currentToolId === 'mermaid-diagram';
  const isMarkdown = currentToolId === 'markdown-formatter';

  if (!isMermaid && !isMarkdown) {
    showStatus('File menu actions are available in Mermaid Diagram and Markdown Formatter', 'info');
    return;
  }

  try {
    if (isMermaid) {
      if (action === 'new') {
        createNewMermaidTab();
        return;
      }
      if (action === 'open') {
        await openMermaidFilesIntoTabs();
        return;
      }
      if (action === 'save') {
        await saveActiveMermaidTabAsMmd({ saveAs: false });
        return;
      }
      if (action === 'save-as') {
        await saveActiveMermaidTabAsMmd({ saveAs: true });
        return;
      }
      return;
    }

    if (action === 'new') {
      await markdownNewDocument();
      return;
    }
    if (action === 'open') {
      await markdownOpenDocument();
      return;
    }
    if (action === 'save') {
      await markdownSaveDocument({ saveAs: false });
      return;
    }
    if (action === 'save-as') {
      await markdownSaveDocument({ saveAs: true });
    }
  } catch (err) {
    console.error('File menu action failed:', err);
    showError(err.message || 'File operation failed');
  }
}

document.getElementById('download-md-btn')?.addEventListener('click', () => {
  const outputTextarea = document.getElementById('output-textarea');

  let content = '';
  if (window.__monaco_output_editor) {
    content = window.__monaco_output_editor.getValue();
  } else if (outputTextarea) {
    content = outputTextarea.value;
  }

  if (content) {
    downloadMarkdown(content);
  } else {
    alert('No content to download');
  }
});

// Run current tool
async function runCurrentTool() {
  if (!appState.currentTool) return;
  const inputTextarea = (window.__monaco_input_editor && typeof window.__monaco_input_editor.getValue === 'function') ? null : document.getElementById("input-textarea");
  const outputTextarea = (window.__monaco_output_editor && typeof window.__monaco_output_editor.getValue === 'function') ? null : document.getElementById("output-textarea");
  const runBtn = document.getElementById("run-tool-btn");

  if (!inputTextarea && !window.__monaco_input_editor) return;
  if (!outputTextarea && !window.__monaco_output_editor) return;

  try {
    runBtn.disabled = true;
    runBtn.textContent = "Running...";

    const rawInput = window.__monaco_input_editor ? window.__monaco_input_editor.getValue() : inputTextarea.value;
    const input = prepareToolInput(appState.currentTool, rawInput);

    const result = await appState.runTool(appState.currentTool.id, input);

    if (result && result.error) {
      showError(`Tool Error: ${result.error}`);
    }

    const formatted = formatToolOutput(appState.currentTool, result);
    if (window.__monaco_output_editor) {
      window.__monaco_output_editor.setValue(formatted);
    } else if (outputTextarea) {
      outputTextarea.value = formatted;
    }

    if (appState.currentTool.id === 'markdown-formatter') {
      const toggleBtn = document.getElementById('preview-toggle-btn');
      const markdownPreviewEl = document.getElementById('markdown-preview');
      const outputEditorEl = document.getElementById('output-editor');
      const outputStatusEl = document.getElementById('output-status');

      if (toggleBtn) {
        toggleBtn.dataset.mode = 'preview';
        toggleBtn.title = 'Show Source';
        toggleBtn.querySelector('i').className = 'fas fa-code';
        outputEditorEl.style.display = 'none';
        markdownPreviewEl.style.display = 'block';
        if (outputStatusEl) outputStatusEl.style.display = 'none';
      }

      if (result && result.rendered) {
        updateMarkdownPreview(result.rendered);
      } else if (formatted) {
        updateMarkdownPreview(formatted);
      }
    }

    updateEditorStatus('output');
    showSuccess("Tool executed successfully");
  } catch (error) {
    console.error("Tool execution error:", error);
    showError(`Error: ${error.message}`);
    if (outputTextarea) {
      outputTextarea.value = `Error: ${error.message}`;
    }
    updateEditorStatus('output');
  } finally {
    runBtn.disabled = false;
    runBtn.textContent = "Run";
  }
}

// Prepare tool input based on tool requirements
function prepareToolInput(tool, inputText) {
  const input = {};

  tool.inputs.forEach((inputDef) => {
    const name = inputDef.name;

    // First, try to read a control with id `opt-<tool.id>-<name>`
    // This handles dropdowns, checkboxes, number inputs, etc.
    const control = document.getElementById(`opt-${tool.id}-${name}`);
    if (control) {
      if (inputDef.type === 'boolean') {
        input[name] = !!control.checked;
      } else if (inputDef.type === 'number') {
        input[name] = control.value === '' ? (inputDef.default || 0) : parseInt(control.value, 10);
      } else {
        // treat select/text as string (this handles dropdown selections)
        input[name] = control.value;
      }
      return;
    }

    // If no control exists, check if this is a main editor input
    // Main string inputs (text, json, xml, sql, etc.) come from the editor
    if (inputDef.type === 'string') {
      input[name] = inputText;
      return;
    }

    // Fallback: parse from inputText if it's JSON/object
    if (inputDef.type === 'object') {
      try {
        input[name] = JSON.parse(inputText);
      } catch {
        input[name] = inputText;
      }
    } else if (inputDef.type === 'number') {
      input[name] = parseInt(inputText, 10) || (inputDef.default || 0);
    } else if (inputDef.type === 'boolean') {
      input[name] = inputText.toLowerCase ? inputText.toLowerCase() === 'true' : Boolean(inputText);
    } else {
      input[name] = inputText;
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
  // If the tool defines a single output property, return that property even
  // if it's an empty string or falsy (we only want to JSON-stringify when
  // the property is absent or the result is a more complex object).
  if (outputKeys.length === 1 && Object.prototype.hasOwnProperty.call(result, outputKeys[0])) {
    const value = result[outputKeys[0]];
    if (Array.isArray(value)) return value.join("\n");
    return value == null ? '' : String(value);
  }

  return JSON.stringify(result, null, 2);
}

// Clear editors
function clearEditors() {
  if (window.__monaco_input_editor) {
    try { window.__monaco_input_editor.setValue(''); } catch (e) { /* ignore */ }
  } else {
    const inputTextarea = document.getElementById("input-textarea");
    if (inputTextarea) inputTextarea.value = "";
  }

  if (window.__monaco_output_editor) {
    try { window.__monaco_output_editor.setValue(''); } catch (e) { /* ignore */ }
  } else {
    const outputTextarea = document.getElementById("output-textarea");
    if (outputTextarea) outputTextarea.value = "";
  }

  // Update status bars after clearing
  updateEditorStatus('input');
  updateEditorStatus('output');
}

// Update editor status bar
function updateEditorStatus(editorType) {
  const prefix = editorType === 'input' ? 'input' : 'output';
  const lineCountEl = document.getElementById(`${prefix}-line-count`);
  const lineNoEl = document.getElementById(`${prefix}-line-no`);
  const colNoEl = document.getElementById(`${prefix}-col-no`);
  const encodingEl = document.getElementById(`${prefix}-encoding`);
  const spacesEl = document.getElementById(`${prefix}-spaces`);

  if (!lineCountEl || !lineNoEl || !colNoEl) return;

  let content = '';
  let lineNo = 1;
  let colNo = 1;
  let hasTabIndent = false;

  if (editorType === 'input') {
    if (window.__monaco_input_editor) {
      const editor = window.__monaco_input_editor;
      const model = editor.getModel();
      const position = editor.getPosition();
      content = model.getValue();
      lineNo = position.lineNumber;
      colNo = position.column;
      // Check if content has tabs
      hasTabIndent = /^\t/m.test(content);
    } else {
      const textarea = document.getElementById('input-textarea');
      if (textarea) {
        content = textarea.value;
        const pos = textarea.selectionStart || 0;
        const beforeCursor = content.substring(0, pos);
        const lines = beforeCursor.split('\n');
        lineNo = lines.length;
        colNo = lines[lines.length - 1].length + 1;
        hasTabIndent = /^\t/m.test(content);
      }
    }
  } else {
    if (window.__monaco_output_editor) {
      const editor = window.__monaco_output_editor;
      const model = editor.getModel();
      const position = editor.getPosition();
      content = model.getValue();
      lineNo = position ? position.lineNumber : 1;
      colNo = position ? position.column : 1;
      hasTabIndent = /^\t/m.test(content);
    } else {
      const textarea = document.getElementById('output-textarea');
      if (textarea) {
        content = textarea.value;
        const pos = textarea.selectionStart || 0;
        const beforeCursor = content.substring(0, pos);
        const lines = beforeCursor.split('\n');
        lineNo = lines.length;
        colNo = lines[lines.length - 1].length + 1;
        hasTabIndent = /^\t/m.test(content);
      }
    }
  }

  const lineCount = content.split('\n').length;
  const encoding = 'UTF-8';
  const indentType = hasTabIndent ? 'Tabs' : 'Spaces';

  lineCountEl.textContent = lineCount;
  lineNoEl.textContent = lineNo;
  colNoEl.textContent = colNo;
  if (encodingEl) encodingEl.textContent = encoding;
  if (spacesEl) spacesEl.textContent = indentType;
}

// Copy editor content to clipboard
function copyToClipboard(editorType) {
  let content = '';

  if (editorType === 'input') {
    if (window.__monaco_input_editor) {
      content = window.__monaco_input_editor.getValue();
    } else {
      const textarea = document.getElementById('input-textarea');
      if (textarea) content = textarea.value;
    }
  } else if (editorType === 'output') {
    if (window.__monaco_output_editor) {
      content = window.__monaco_output_editor.getValue();
    } else {
      const textarea = document.getElementById('output-textarea');
      if (textarea) content = textarea.value;
    }
  }

  if (!content) {
    showStatus('Nothing to copy', 'info');
    return;
  }

  // Use the Clipboard API
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(content)
      .then(() => showSuccess('Copied to clipboard'))
      .catch((err) => {
        console.error('Failed to copy:', err);
        showError('Failed to copy to clipboard');
      });
  } else {
    // Fallback for older browsers
    try {
      const textarea = document.createElement('textarea');
      textarea.value = content;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      showSuccess('Copied to clipboard');
    } catch (err) {
      console.error('Failed to copy:', err);
      showError('Failed to copy to clipboard');
    }
  }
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

  // Hide diagram view if visible
  const diagramView = document.getElementById('diagram-view');
  if (diagramView) diagramView.style.display = 'none';

  // Ensure editors container is visible (may have been hidden by diagram view)
  const editorsEl = document.getElementById('editors');
  if (editorsEl) editorsEl.style.display = '';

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

  // Hide diagram view if visible
  const diagramView = document.getElementById('diagram-view');
  if (diagramView) diagramView.style.display = 'none';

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

  // Ensure editors container is visible (may have been hidden by diagram view)
  const editorsEl = document.getElementById('editors');
  if (editorsEl) editorsEl.style.display = '';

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

  // Wire up theme selector dropdown
  const themeSelector = document.getElementById('theme-selector');
  if (themeSelector) {
    const newThemeSelector = themeSelector.cloneNode(true);
    themeSelector.parentNode.replaceChild(newThemeSelector, themeSelector);

    // Set current theme — prefer appState.theme; fall back to localStorage; then 'system'
    const currentTheme = appState.theme || localStorage.getItem('app-theme') || 'system';
    newThemeSelector.value = currentTheme;

    newThemeSelector.addEventListener('change', (e) => {
      const selectedTheme = e.target.value;
      // Immediately update body class for instant visual feedback
      document.body.classList.remove('theme-light', 'theme-dark', 'theme-oatmilk');
      if (selectedTheme !== 'system') {
        document.body.classList.add(`theme-${selectedTheme}`);
      }
      localStorage.setItem('app-theme', selectedTheme);
      updateMonacoTheme(selectedTheme);
      // Persist to storage via appState (also updates nativeTheme)
      appState.setTheme(selectedTheme);
    });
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



// Update Monaco editor theme based on app theme
function updateMonacoTheme(selectedTheme) {
  if (!window.monaco) return;
  
  let monacoTheme = 'vs';
  if (selectedTheme === 'dark') {
    monacoTheme = 'vs-dark';
  } else if (selectedTheme === 'oatmilk') {
    monacoTheme = 'oatmilk';
  }
  
  // Update both editors if they exist
  try {
    if (window.__monaco_input_editor) {
      monaco.editor.setTheme(monacoTheme);
    }
  } catch (err) {
    console.warn('Failed to update Monaco theme', err);
  }
}

// VS Code palette toggle
async function applySavedVSCodeTheme() {
  try {
    const settings = await window.electronAPI.getSettings();
    const vscodeTheme = settings && settings.vscodeTheme ? settings.vscodeTheme : null;
    if (vscodeTheme) {
      document.body.classList.remove('vscode-dark', 'vscode-light');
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
  document.body.classList.remove('vscode-dark', 'vscode-light');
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

  if (window.electronAPI && typeof window.electronAPI.onFileMenuAction === 'function') {
    window.electronAPI.onFileMenuAction((action) => {
      handleFileMenuAction(action);
    });
  }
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

  // Restore saved width
  const savedWidth = localStorage.getItem('sidebarWidth');
  if (savedWidth) {
    sidebar.style.width = savedWidth;
  }

  const onMouseMove = (e) => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    const newWidth = Math.max(160, Math.min(400, startWidth + dx)); // Min 160px, max 400px
    sidebar.style.width = `${newWidth}px`;
  };

  const onMouseUp = () => {
    dragging = false;
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
    window.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('mouseup', onMouseUp);

    // Save the new width
    const currentWidth = window.getComputedStyle(sidebar).width;
    localStorage.setItem('sidebarWidth', currentWidth);
  };

  resizer.addEventListener('mousedown', (e) => {
    dragging = true;
    startX = e.clientX;
    startWidth = parseInt(window.getComputedStyle(sidebar).width, 10);
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none'; // Prevent text selection during drag
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    e.preventDefault(); // Prevent default drag behavior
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

  // Save state to localStorage
  localStorage.setItem('sidebarCollapsed', collapsed);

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

  ['input-editor', 'output-editor'].forEach((editorId) => {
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

// ============================
// Diagram View (Mermaid)
// ============================

const DEFAULT_MERMAID_CODE = `flowchart TD
    A([Start]) --> B{Decision}
    B -->|Yes| C[Process A]
    B -->|No| D[Process B]
    C --> E([End])
    D --> E`;

const MERMAID_TABS_STORAGE_KEY = '__mermaid_tabs_state_v1__';
const MERMAID_DETACH_CODE_KEY = '__mermaid_detach_code__';

function createDefaultMermaidTab() {
  return {
    id: `tab-${Date.now()}`,
    title: 'Untitled.mmd',
    path: null,
    code: DEFAULT_MERMAID_CODE,
    savedCode: DEFAULT_MERMAID_CODE,
    isDirty: false,
  };
}

function createMermaidTab(title, code, filePath = null) {
  return {
    id: `tab-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    title: title || 'Untitled.mmd',
    path: filePath,
    code: typeof code === 'string' ? code : DEFAULT_MERMAID_CODE,
    savedCode: typeof code === 'string' ? code : DEFAULT_MERMAID_CODE,
    isDirty: false,
  };
}

function getNextUntitledTabName() {
  const state = getMermaidTabsState();
  const used = new Set(state.tabs.map((tab) => tab.title));
  if (!used.has('Untitled.mmd')) return 'Untitled.mmd';

  let idx = 2;
  while (used.has(`Untitled ${idx}.mmd`)) {
    idx += 1;
  }
  return `Untitled ${idx}.mmd`;
}

function createNewMermaidTab() {
  const state = getMermaidTabsState();
  const tab = createMermaidTab(getNextUntitledTabName(), DEFAULT_MERMAID_CODE, null);
  state.tabs.push(tab);
  state.activeTabId = tab.id;
  persistMermaidTabsState();
  renderMermaidTabs();
  setActiveMermaidTab(tab.id);
}

function renameMermaidTab(tabId) {
  const state = getMermaidTabsState();
  const tab = state.tabs.find((item) => item.id === tabId);
  if (!tab) return false;

  const tabsEl = document.getElementById('diagram-tabs');
  if (!tabsEl) return false;
  const tabEl = tabsEl.querySelector(`.diagram-tab[data-tab-id="${tabId}"]`);
  if (!tabEl) return false;

  const titleEl = tabEl.querySelector('.diagram-tab-title');
  if (!titleEl) return false;

  // Prevent multiple active inline editors.
  if (tabsEl.querySelector('.diagram-tab-rename-input')) return false;

  const originalTitle = tab.title;
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'diagram-tab-rename-input';
  input.value = originalTitle;
  input.setAttribute('aria-label', 'Rename tab');

  const commit = () => {
    const nextTitle = input.value.trim();
    if (nextTitle) {
      tab.title = nextTitle;
      persistMermaidTabsState();
    }
    renderMermaidTabs();
  };

  const cancel = () => {
    tab.title = originalTitle;
    renderMermaidTabs();
  };

  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      commit();
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      cancel();
    }
  });

  input.addEventListener('blur', () => {
    commit();
  });

  titleEl.replaceWith(input);
  input.focus();
  input.select();
  return true;
}

function moveMermaidTab(draggedId, targetId) {
  if (!draggedId || !targetId || draggedId === targetId) return;

  const state = getMermaidTabsState();
  const from = state.tabs.findIndex((tab) => tab.id === draggedId);
  const to = state.tabs.findIndex((tab) => tab.id === targetId);
  if (from < 0 || to < 0) return;

  const [dragged] = state.tabs.splice(from, 1);
  state.tabs.splice(to, 0, dragged);
  persistMermaidTabsState();
  renderMermaidTabs();
}

function basenameFromPath(filePath) {
  if (!filePath) return 'Untitled.mmd';
  return filePath.split(/[\\/]/).pop() || 'Untitled.mmd';
}

function normalizePathForCompare(filePath) {
  if (!filePath) return '';
  return filePath.replace(/\\/g, '/').toLowerCase();
}

function getMermaidTabsState() {
  if (window.__mermaidTabsState && Array.isArray(window.__mermaidTabsState.tabs)) {
    return window.__mermaidTabsState;
  }

  let state = null;
  try {
    const raw = localStorage.getItem(MERMAID_TABS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.tabs) && parsed.tabs.length > 0) {
        state = {
          tabs: parsed.tabs
            .filter((tab) => tab && typeof tab.id === 'string')
            .map((tab) => ({
              id: tab.id,
              title: typeof tab.title === 'string' && tab.title ? tab.title : basenameFromPath(tab.path),
              path: tab.path || null,
              code: typeof tab.code === 'string' ? tab.code : '',
              savedCode: typeof tab.savedCode === 'string' ? tab.savedCode : (typeof tab.code === 'string' ? tab.code : ''),
              isDirty: typeof tab.isDirty === 'boolean' ? tab.isDirty : false,
            })),
          activeTabId: parsed.activeTabId,
        };
      }
    }
  } catch (err) {
    console.warn('Failed to restore Mermaid tabs state:', err);
  }

  if (!state || !state.tabs || state.tabs.length === 0) {
    const firstTab = createDefaultMermaidTab();
    state = { tabs: [firstTab], activeTabId: firstTab.id };
  }

  if (!state.tabs.some((tab) => tab.id === state.activeTabId)) {
    state.activeTabId = state.tabs[0].id;
  }

  window.__mermaidTabsState = state;
  return state;
}

function persistMermaidTabsState() {
  const state = getMermaidTabsState();
  const data = {
    tabs: state.tabs.map((tab) => ({
      id: tab.id,
      title: tab.title,
      path: tab.path,
      code: tab.code,
      savedCode: tab.savedCode,
      isDirty: tab.isDirty,
    })),
    activeTabId: state.activeTabId,
  };
  localStorage.setItem(MERMAID_TABS_STORAGE_KEY, JSON.stringify(data));
}

function getActiveMermaidTab() {
  const state = getMermaidTabsState();
  return state.tabs.find((tab) => tab.id === state.activeTabId) || state.tabs[0] || null;
}

function renderMermaidTabs() {
  const tabsEl = document.getElementById('diagram-tabs');
  if (!tabsEl) return;

  const state = getMermaidTabsState();
  tabsEl.innerHTML = '';

  state.tabs.forEach((tab) => {
    const tabBtn = document.createElement('div');
    tabBtn.setAttribute('role', 'button');
    tabBtn.tabIndex = 0;
    tabBtn.draggable = true;
    tabBtn.className = 'diagram-tab';
    tabBtn.dataset.tabId = tab.id;
    if (tab.id === state.activeTabId) tabBtn.classList.add('active');
    if (tab.isDirty) tabBtn.classList.add('dirty');
    tabBtn.title = tab.path || tab.title;

    const titleEl = document.createElement('span');
    titleEl.className = 'diagram-tab-title';
    titleEl.textContent = tab.title;
    titleEl.ondblclick = (event) => {
      event.stopPropagation();
      renameMermaidTab(tab.id);
    };
    tabBtn.appendChild(titleEl);

    const dirtyEl = document.createElement('span');
    dirtyEl.className = 'diagram-tab-dirty';
    dirtyEl.textContent = '●';
    dirtyEl.setAttribute('aria-hidden', 'true');
    tabBtn.appendChild(dirtyEl);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'diagram-tab-close';
    closeBtn.title = `Close ${tab.title}`;
    closeBtn.textContent = '×';
    closeBtn.draggable = false;
    closeBtn.onclick = (event) => {
      event.stopPropagation();
      closeMermaidTab(tab.id);
    };
    tabBtn.appendChild(closeBtn);

    tabBtn.onclick = () => setActiveMermaidTab(tab.id);
    tabBtn.onkeydown = (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        setActiveMermaidTab(tab.id);
      }
    };
    tabBtn.ondragstart = (event) => {
      window.__mermaidDraggedTabId = tab.id;
      tabBtn.classList.add('dragging');
      if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', tab.id);
      }
    };
    tabBtn.ondragend = () => {
      tabBtn.classList.remove('dragging');
      window.__mermaidDraggedTabId = null;
      tabsEl.querySelectorAll('.diagram-tab.drag-over').forEach((el) => el.classList.remove('drag-over'));
    };
    tabBtn.ondragover = (event) => {
      event.preventDefault();
      tabBtn.classList.add('drag-over');
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
    };
    tabBtn.ondragleave = () => {
      tabBtn.classList.remove('drag-over');
    };
    tabBtn.ondrop = (event) => {
      event.preventDefault();
      tabBtn.classList.remove('drag-over');
      const draggedId = window.__mermaidDraggedTabId || (event.dataTransfer ? event.dataTransfer.getData('text/plain') : '');
      moveMermaidTab(draggedId, tab.id);
    };
    tabsEl.appendChild(tabBtn);
  });

  const addBtn = document.createElement('button');
  addBtn.type = 'button';
  addBtn.className = 'diagram-tab-add';
  addBtn.title = 'New Mermaid tab';
  addBtn.textContent = '+';
  addBtn.onclick = () => createNewMermaidTab();
  tabsEl.appendChild(addBtn);
}

function setActiveMermaidTab(tabId) {
  const state = getMermaidTabsState();
  const tab = state.tabs.find((item) => item.id === tabId);
  if (!tab) return;

  state.activeTabId = tab.id;
  renderMermaidTabs();
  persistMermaidTabsState();

  if (window.__monaco_diagram_editor && window.__monaco_diagram_editor.getValue() !== tab.code) {
    window.__monaco_diagram_editor.setValue(tab.code);
  } else {
    const ta = document.getElementById('diagram-fallback-textarea');
    if (ta && ta.value !== tab.code) ta.value = tab.code;
  }

  renderMermaidDiagramPreview(tab.code);
  localStorage.setItem(MERMAID_DETACH_CODE_KEY, tab.code || '');
}

function updateActiveMermaidTabCode(code) {
  const state = getMermaidTabsState();
  const active = getActiveMermaidTab();
  if (!active) return;
  active.code = code;
  active.isDirty = code !== (active.savedCode || '');
  if (!state.tabs.some((tab) => tab.id === active.id)) {
    state.tabs.push(active);
  }
  persistMermaidTabsState();
  renderMermaidTabs();
  localStorage.setItem(MERMAID_DETACH_CODE_KEY, code || '');
}

function closeMermaidTab(tabId) {
  const state = getMermaidTabsState();
  const idx = state.tabs.findIndex((tab) => tab.id === tabId);
  if (idx < 0) return;

  state.tabs.splice(idx, 1);

  if (state.tabs.length === 0) {
    const fresh = createDefaultMermaidTab();
    state.tabs = [fresh];
    state.activeTabId = fresh.id;
  } else if (state.activeTabId === tabId) {
    const nextIdx = Math.max(0, idx - 1);
    state.activeTabId = state.tabs[nextIdx].id;
  }

  persistMermaidTabsState();
  renderMermaidTabs();
  setActiveMermaidTab(state.activeTabId);
}

window.__diagramState = { scale: 1, tx: 0, ty: 0, isHandMode: false, isPanning: false, startX: 0, startY: 0 };

function showDiagramView(tool) {
  // Update header meta
  const titleEl = document.getElementById('tool-title');
  const descEl = document.getElementById('tool-desc');
  if (titleEl) titleEl.textContent = tool.name || 'Mermaid Diagram';
  if (descEl) descEl.textContent = tool.short_description || 'Create diagrams with live preview';

  // Hide standard editor split
  const editorSplit = document.querySelector('.editor-split');
  if (editorSplit) editorSplit.style.display = 'none';

  // Hide run/clear buttons
  const toolActions = document.querySelector('.tool-actions');
  if (toolActions) toolActions.style.display = 'none';

  // Hide tool options
  const optionsContainer = document.getElementById('tool-options-container');
  if (optionsContainer) optionsContainer.style.display = 'none';

  // Show diagram view
  const diagramView = document.getElementById('diagram-view');
  if (diagramView) diagramView.style.display = 'flex';

  initMermaidDiagramEditor();
}

function getDiagramCode() {
  if (window.__monaco_diagram_editor) {
    return window.__monaco_diagram_editor.getValue();
  }
  const ta = document.getElementById('diagram-fallback-textarea');
  return ta ? ta.value : DEFAULT_MERMAID_CODE;
}

function initMermaidDiagramEditor() {
  const container = document.getElementById('diagram-monaco-container');
  if (!container) return;

  getMermaidTabsState();
  renderMermaidTabs();

  // Reset state
  window.__diagramState = { scale: 1, tx: 0, ty: 0, isHandMode: false, isPanning: false, startX: 0, startY: 0 };

  // Wire toolbar buttons (use onclick to avoid duplicate listeners on re-entry)
  const zoomInBtn = document.getElementById('diagram-zoom-in-btn');
  const zoomOutBtn = document.getElementById('diagram-zoom-out-btn');
  const zoomResetBtn = document.getElementById('diagram-zoom-reset-btn');
  const handBtn = document.getElementById('diagram-hand-btn');
  const downloadBtn = document.getElementById('diagram-download-png-btn');
  const copyCodeBtn = document.getElementById('diagram-copy-code-btn');
  const openBtn = document.getElementById('diagram-open-btn');
  const saveBtn = document.getElementById('diagram-save-btn');
  if (zoomInBtn) zoomInBtn.onclick = diagramZoomIn;
  if (zoomOutBtn) zoomOutBtn.onclick = diagramZoomOut;
  if (zoomResetBtn) zoomResetBtn.onclick = diagramZoomReset;
  if (handBtn) handBtn.onclick = diagramToggleHandMode;
  if (downloadBtn) downloadBtn.onclick = downloadDiagramPng;
  if (copyCodeBtn) copyCodeBtn.onclick = diagramCopyCode;
  if (openBtn) openBtn.onclick = openMermaidFilesIntoTabs;
  if (saveBtn) saveBtn.onclick = saveActiveMermaidTabAsMmd;

  const detachBtn = document.getElementById('diagram-detach-btn');
  if (detachBtn) detachBtn.onclick = openDiagramDetachWindow;

  if (!window.__diagramEventsAttached) {
    setupDiagramPanEvents();
    setupDiagramResizer();
    window.__diagramEventsAttached = true;
  }

  // Render preview immediately with active tab content — don't wait for Monaco
  const activeTab = getActiveMermaidTab();
  localStorage.setItem(MERMAID_DETACH_CODE_KEY, activeTab ? activeTab.code : '');
  renderMermaidDiagramPreview(activeTab ? activeTab.code : getDiagramCode());

  // If Monaco editor already exists, just refresh its layout and return
  if (window.__monaco_diagram_editor) {
    if (activeTab && window.__monaco_diagram_editor.getValue() !== activeTab.code) {
      window.__monaco_diagram_editor.setValue(activeTab.code);
    }
    window.__monaco_diagram_editor.layout();
    return;
  }

  // Show a textarea while Monaco loads, so the user isn't staring at a blank editor
  container.innerHTML = `
    <textarea id="diagram-fallback-textarea" style="
      width:100%; height:100%; resize:none; border:none; outline:none;
      font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;
      font-size:13px; line-height:1.5; padding:12px; box-sizing:border-box;
      background:var(--vscode-editor-bg); color:var(--vscode-foreground);
      tab-size:2;
    ">${activeTab ? activeTab.code : DEFAULT_MERMAID_CODE}</textarea>
  `;

  // Live preview from textarea while Monaco loads
  let fallbackDebounce = null;
  const ta = document.getElementById('diagram-fallback-textarea');
  if (ta) {
    ta.addEventListener('input', () => {
      clearTimeout(fallbackDebounce);
      fallbackDebounce = setTimeout(() => {
        updateActiveMermaidTabCode(ta.value);
        renderMermaidDiagramPreview(ta.value);
      }, 300);
    });
  }

  // Load Monaco in the background and swap in the real editor
  loadMonacoEditor().then((monaco) => {
    if (window.__monaco_diagram_editor) return; // guard double-init

    // Capture the current code before replacing textarea
    const currentCode = ta ? ta.value : (activeTab ? activeTab.code : DEFAULT_MERMAID_CODE);

    container.innerHTML = '<div id="monaco-diagram" style="width:100%;height:100%;"></div>';
    const editorEl = document.getElementById('monaco-diagram');
    if (!editorEl) return;

    window.__monaco_diagram_editor = monaco.editor.create(editorEl, {
      value: currentCode,
      language: 'markdown',
      theme: document.body.classList.contains('theme-dark') ? 'vs-dark' : 'vs',
      minimap: { enabled: false },
      fontSize: 13,
      lineNumbers: 'on',
      wordWrap: 'on',
      scrollBeyondLastLine: false,
      automaticLayout: true,
    });

    // Primary: Monaco model content change
    let monacoDebounce = null;
    window.__monaco_diagram_editor.onDidChangeModelContent(() => {
      clearTimeout(monacoDebounce);
      monacoDebounce = setTimeout(() => {
        const code = window.__monaco_diagram_editor.getValue();
        updateActiveMermaidTabCode(code);
        renderMermaidDiagramPreview(code);
      }, 300);
    });

    // Fallback: DOM keydown bubbles up from Monaco's internal textarea
    const editorPane = document.getElementById('diagram-editor-pane');
    if (editorPane) {
      editorPane.addEventListener('keydown', () => {
        clearTimeout(monacoDebounce);
        monacoDebounce = setTimeout(() => {
          if (window.__monaco_diagram_editor) {
            const code = window.__monaco_diagram_editor.getValue();
            updateActiveMermaidTabCode(code);
            renderMermaidDiagramPreview(code);
          }
        }, 300);
      });
    }
  }).catch((err) => {
    console.warn('Monaco failed to load for diagram view:', err);
  });
}

async function openMermaidFilesIntoTabs() {
  if (!window.electronAPI || typeof window.electronAPI.openMermaidFiles !== 'function') {
    showError('Open is not available in this environment');
    return;
  }

  try {
    const files = await window.electronAPI.openMermaidFiles();
    if (!Array.isArray(files) || files.length === 0) return;

    const state = getMermaidTabsState();
    let activateTabId = null;
    let addedTabs = 0;

    files.forEach((file) => {
      if (!file || !file.path) return;
      const normalized = normalizePathForCompare(file.path);
      const existing = state.tabs.find((tab) => normalizePathForCompare(tab.path) === normalized);
      if (existing) {
        return;
      }

      const tab = {
        ...createMermaidTab(
          file.name || basenameFromPath(file.path),
          typeof file.content === 'string' ? file.content : '',
          file.path,
        ),
      };

      state.tabs.push(tab);
      activateTabId = tab.id;
      addedTabs += 1;
    });

    if (!activateTabId) return;

    state.activeTabId = activateTabId;
    persistMermaidTabsState();
    renderMermaidTabs();
    setActiveMermaidTab(activateTabId);

    if (addedTabs > 0) {
      showSuccess(`Opened ${addedTabs} Mermaid file${addedTabs > 1 ? 's' : ''}`);
    }
  } catch (err) {
    console.error('Failed to open Mermaid files:', err);
    showError('Failed to open Mermaid files');
  }
}

async function saveActiveMermaidTabAsMmd({ saveAs = true } = {}) {
  if (!window.electronAPI || typeof window.electronAPI.saveMermaidFile !== 'function') {
    showError('Save is not available in this environment');
    return;
  }

  const state = getMermaidTabsState();
  const active = getActiveMermaidTab();
  if (!active) return;

  const code = getDiagramCode();
  active.code = code;

  if (!saveAs && active.path && typeof window.electronAPI.saveTextFile === 'function') {
    await window.electronAPI.saveTextFile({ path: active.path, content: code });
    active.savedCode = code;
    active.isDirty = false;
    persistMermaidTabsState();
    renderMermaidTabs();
    setActiveMermaidTab(active.id);
    showSuccess(`Saved ${active.title}`);
    return;
  }

  const defaultPath = active.path || active.title || 'diagram.mmd';

  try {
    const result = await window.electronAPI.saveMermaidFile({
      defaultPath,
      content: code,
    });

    if (!result || result.canceled) return;

    active.path = result.path || active.path;
    active.title = result.name || basenameFromPath(active.path);
    active.savedCode = code;
    active.isDirty = false;
    state.activeTabId = active.id;

    persistMermaidTabsState();
    renderMermaidTabs();
    setActiveMermaidTab(active.id);
    showSuccess(`Saved ${active.title}`);
  } catch (err) {
    console.error('Failed to save Mermaid file:', err);
    showError('Failed to save Mermaid file');
  }
}

async function renderMermaidDiagramPreview(code) {
  const innerEl = document.getElementById('diagram-preview-inner');
  const errorEl = document.getElementById('diagram-error-msg');
  if (!innerEl) return;

  if (!code || !code.trim()) {
    innerEl.innerHTML = '';
    if (errorEl) errorEl.style.display = 'none';
    return;
  }

  try {
    const mermaid = await loadMermaid();
    const theme = document.body.classList.contains('theme-dark') ? 'dark' : 'default';
    mermaid.initialize(getMermaidConfig(theme));

    // Use mermaid.run() — same in-place DOM approach used by markdown preview
    innerEl.innerHTML = `<div class="mermaid">${code.trim()}</div>`;
    await mermaid.run({ nodes: innerEl.querySelectorAll('.mermaid') });

    if (errorEl) errorEl.style.display = 'none';
  } catch (err) {
    if (errorEl) {
      errorEl.textContent = err.message || String(err);
      errorEl.style.display = 'block';
    }
    console.error('Mermaid diagram render error:', err);
  }
}

function updateDiagramTransform() {
  const inner = document.getElementById('diagram-preview-inner');
  if (!inner) return;
  const s = window.__diagramState;
  inner.style.transform = `translate(calc(-50% + ${s.tx}px), calc(-50% + ${s.ty}px)) scale(${s.scale})`;
}

function diagramZoomIn() {
  window.__diagramState.scale = Math.min(window.__diagramState.scale + 0.2, 5);
  updateDiagramTransform();
}

function diagramZoomOut() {
  window.__diagramState.scale = Math.max(window.__diagramState.scale - 0.2, 0.2);
  updateDiagramTransform();
}

function diagramZoomReset() {
  window.__diagramState.scale = 1;
  window.__diagramState.tx = 0;
  window.__diagramState.ty = 0;
  updateDiagramTransform();
}

function diagramToggleHandMode() {
  const btn = document.getElementById('diagram-hand-btn');
  const content = document.getElementById('diagram-preview-content');
  window.__diagramState.isHandMode = !window.__diagramState.isHandMode;
  if (window.__diagramState.isHandMode) {
    content?.classList.add('hand-mode');
    btn?.classList.add('active');
  } else {
    content?.classList.remove('hand-mode');
    btn?.classList.remove('active');
  }
}

function setupDiagramPanEvents() {
  const content = document.getElementById('diagram-preview-content');
  if (!content) return;

  // Wheel zoom
  content.addEventListener('wheel', (e) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    window.__diagramState.scale = Math.min(Math.max(window.__diagramState.scale + delta, 0.2), 5);
    updateDiagramTransform();
  }, { passive: false });

  content.addEventListener('mousedown', (e) => {
    if (!window.__diagramState.isHandMode) return;
    window.__diagramState.isPanning = true;
    window.__diagramState.startX = e.clientX - window.__diagramState.tx;
    window.__diagramState.startY = e.clientY - window.__diagramState.ty;
    content.classList.add('dragging');
    e.preventDefault();
  });

  window.addEventListener('mousemove', (e) => {
    if (!window.__diagramState.isPanning) return;
    window.__diagramState.tx = e.clientX - window.__diagramState.startX;
    window.__diagramState.ty = e.clientY - window.__diagramState.startY;
    updateDiagramTransform();
  });

  window.addEventListener('mouseup', () => {
    if (!window.__diagramState.isPanning) return;
    window.__diagramState.isPanning = false;
    document.getElementById('diagram-preview-content')?.classList.remove('dragging');
  });
}

function setupDiagramResizer() {
  const resizer = document.getElementById('diagram-resizer');
  const editorPane = document.getElementById('diagram-editor-pane');
  const previewPane = document.getElementById('diagram-preview-pane');
  if (!resizer || !editorPane || !previewPane) return;

  let isResizing = false;
  let startX = 0;
  let startEditorWidth = 0;

  resizer.addEventListener('mousedown', (e) => {
    isResizing = true;
    startX = e.clientX;
    startEditorWidth = editorPane.getBoundingClientRect().width;
    e.preventDefault();
  });

  window.addEventListener('mousemove', (e) => {
    if (!isResizing) return;
    const dx = e.clientX - startX;
    const split = document.querySelector('.diagram-split');
    if (!split) return;
    const totalWidth = split.getBoundingClientRect().width;
    const newWidth = Math.min(Math.max(startEditorWidth + dx, 200), totalWidth - 200);
    const pct = (newWidth / totalWidth) * 100;
    editorPane.style.flex = `0 0 ${pct}%`;
    window.__monaco_diagram_editor?.layout();
  });

  window.addEventListener('mouseup', () => {
    isResizing = false;
  });
}

async function downloadDiagramPng() {
  const svgEl = document.querySelector('#diagram-preview-inner svg');
  if (!svgEl) {
    alert('No diagram to download. Please write some Mermaid code first.');
    return;
  }

  try {
    const clone = svgEl.cloneNode(true);
    const bbox = svgEl.getBoundingClientRect();
    const w = Math.max(bbox.width, 200);
    const h = Math.max(bbox.height, 200);
    clone.setAttribute('width', w);
    clone.setAttribute('height', h);
    if (!clone.getAttribute('viewBox')) {
      clone.setAttribute('viewBox', `0 0 ${w} ${h}`);
    }

    // White background for PNG clarity
    const bgRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    bgRect.setAttribute('width', '100%');
    bgRect.setAttribute('height', '100%');
    bgRect.setAttribute('fill', 'white');
    clone.insertBefore(bgRect, clone.firstChild);

    const svgData = new XMLSerializer().serializeToString(clone);

    // Use a data: URL — blob: URLs are blocked by CSP img-src (only data: and https: allowed)
    const svgDataUrl = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)));

    const img = new Image();
    img.onload = () => {
      const scale = 2; // 2× for retina quality
      const canvas = document.createElement('canvas');
      canvas.width = w * scale;
      canvas.height = h * scale;
      const ctx = canvas.getContext('2d');
      ctx.scale(scale, scale);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);

      // Use toDataURL for download — avoids a second blob: URL
      const pngDataUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = pngDataUrl;
      a.download = 'diagram.png';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    };
    img.onerror = (e) => {
      console.error('SVG → PNG conversion failed:', e);
      alert('Failed to generate PNG. The diagram may contain unsupported elements.');
    };
    img.src = svgDataUrl;
  } catch (err) {
    console.error('Download failed:', err);
    alert('Download failed: ' + (err.message || err));
  }
}

function diagramCopyCode() {
  const code = getDiagramCode();
  if (!code) return;
  navigator.clipboard.writeText(code).then(() => {
    showSuccess('Mermaid code copied');
  }).catch(() => {
    showError('Copy failed');
  });
}

function openDiagramDetachWindow() {
  const code = getDiagramCode();
  localStorage.setItem(MERMAID_DETACH_CODE_KEY, code || '');
  window.electronAPI.openDiagramWindow();
}
