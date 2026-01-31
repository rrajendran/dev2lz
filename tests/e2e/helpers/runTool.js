async function runTool(page, toolName, inputText = '') {
  const verbose = !!process.env.TEST_VERBOSE;

  function log(...args) {
    if (verbose) console.log('[runTool]', ...args);
  }

  // Optimized helpers
  async function evaluate(fn, ...args) {
    if (typeof page.evaluate === 'function') return await page.evaluate(fn, ...args);
    return null;
  }

  async function safeClick(selector, timeout = 3000) {
    try {
      if (typeof page.locator === 'function') {
        await page.locator(selector).first().click({ timeout });
        return true;
      }
      if (typeof page.click === 'function') {
        await page.click(selector, { timeout });
        return true;
      }
      await evaluate((sel) => document.querySelector(sel)?.click(), selector);
      return true;
    } catch (e) {
      log('safeClick error', e?.message);
      return false;
    }
  }

  async function safeType(selector, text) {
    try {
      // Try Monaco API with better error handling
      const success = await evaluate((t) => {
        try {
          if (window.__monaco_input_editor?.setValue) {
            window.__monaco_input_editor.setValue(t);
            return true;
          }
        } catch (err) {
          console.error('Monaco setValue error:', err);
        }
        return false;
      }, text);
      
      if (success) {
        log('Input set via Monaco');
        await page.waitForTimeout(150);
        return true;
      }
      
      // Fallback: Monaco not available via API
      log('Monaco API not available - cannot set input without Monaco editor');
      return false;
    } catch (e) {
      log('safeType error', e?.message);
      return false;
    }
  }

  async function readOutput() {
    try {
      // Use Monaco output editor API
      const result = await evaluate(() => {
        if (window.__monaco_output_editor?.getValue) {
          return { success: true, value: window.__monaco_output_editor.getValue(), source: 'monaco-api' };
        }
        // Fallback to reading #monaco-output div text content
        const outputDiv = document.getElementById('monaco-output');
        if (outputDiv) {
          return { success: true, value: outputDiv.innerText || outputDiv.textContent || '', source: 'dom' };
        }
        return { success: false, value: '', source: 'none' };
      });
      
      log('Output read:', result.source, '-', JSON.stringify((result.value || '').substring(0, 80)));
      return (result.value || '').toString().trim();
    } catch (e) {
      log('readOutput error:', e?.message);
      return '';
    }
  }

  async function clearInput() {
    try {
      // Always use clear button to simulate user interaction
      log('Clicking clear button');
      await safeClick('#clear-btn', 1000);
      await page.waitForTimeout(150);
      
      // Verify cleared
      const finalValue = await evaluate(() => 
        window.__monaco_input_editor?.getValue?.() || ''
      );
      log('Final value after clear button:', JSON.stringify(finalValue));
      
      // If clear button didn't work, try direct Monaco API as fallback
      if (finalValue !== '' && finalValue !== null) {
        log('Clear button failed, trying Monaco API');
        await evaluate(() => {
          if (window.__monaco_input_editor?.setValue) {
            window.__monaco_input_editor.setValue('');
          }
        });
        await page.waitForTimeout(100);
        
        const retryValue = await evaluate(() => 
          window.__monaco_input_editor?.getValue?.() || ''
        );
        log('Final value after Monaco API:', JSON.stringify(retryValue));
        return retryValue === '' || retryValue === null;
      }
      
      return finalValue === '' || finalValue === null;
    } catch (e) {
      log('clearInput error', e?.message);
      return false;
    }
  }

  // Main runTool flow
  try {
    log('runTool', toolName, 'input length', (inputText || '').length);
    
    // Pre-step: Clear editor state for test isolation
    try {
      await evaluate(async () => {
        if (window.electronAPI?.clearStore) {
          await window.electronAPI.clearStore('editorState');
        }
      });
      log('Editor state cleared for test isolation');
    } catch (e) {
      log('Warning: Could not clear editor state:', e?.message);
    }
    
    // First, expand all categories to make tools visible (do this EVERY time as they may collapse)
    log('Expanding all categories...');
    const categories = [
      'case_conversion',
      'whitespace',
      'formatters',
      'encoding_and_decoding',
      'structure_conversion',
      'character_transformations',
      'cleanup_and_sanitization',
      'search_and_replace',
      'text_numeric',
      'hashing',
      'escaping'
    ];
    
    await evaluate((cats) => {
      cats.forEach(cat => {
        const btn = document.querySelector(`button.toggle-category[data-category="${cat}"]`);
        // Always expand - click if not active
        if (btn && !btn.classList.contains('active')) {
          btn.click();
        }
      });
    }, categories);
    
    await page.waitForTimeout(400); // Wait longer for categories to fully expand
    
    // Now select the tool - this triggers Monaco initialization
    // Convert tool name to tool ID:
    // - "Title Case" -> "title-case"
    // - "camelCase" -> "camel-case"
    // - "snake_case" -> "snake-case"  
    // - "SCREAMING_SNAKE_CASE" -> "screaming-snake-case"
    // - "kebab-case" -> "kebab-case"
    // - "dot.case" -> "dot-case"
    // - "Trim (both sides)" -> "trim-both" (strip parens, remove "sides")
    // - "Tabs → spaces" -> "tabs-to-spaces"
    const toolId = toolName
      .replace(/\s*→\s*/g, ' to ') // Replace arrow with "to"
      .replace(/\s*\(([^)]+)\)\s*/g, ' $1 ') // Replace (content) with content, keeping spaces
      .replace(/\bsides?\b/gi, '') // Remove "side" or "sides"
      .trim()
      .replace(/([a-z])([A-Z])/g, '$1-$2') // Insert dash before uppercase letters (camelCase)
      .replace(/[_\s.]+/g, '-') // Replace underscores, spaces, dots with dashes
      .replace(/-+/g, '-')  // Collapse multiple consecutive dashes
      .replace(/^-|-$/g, '') // Remove leading/trailing dashes
      .toLowerCase();
    
    log('Selecting tool:', toolName, '(ID:', toolId + ')');
    
    // Re-expand categories right before clicking tool (they may have collapsed)
    await evaluate((cats) => {
      cats.forEach(cat => {
        const btn = document.querySelector(`button.toggle-category[data-category="${cat}"]`);
        const list = document.querySelector(`.tools-list[data-category="${cat}"]`);
        // Expand if collapsed (list display is none or not flex)
        if (btn && list) {
          const isCollapsed = window.getComputedStyle(list).display === 'none';
          if (isCollapsed) {
            btn.click();
          }
        }
      });
    }, categories);
    await page.waitForTimeout(200);
    
    // Try direct tool ID selector first
    const toolSelector = `.tool-item[data-tool-id="${toolId}"]`;
    let toolClicked = await safeClick(toolSelector, 3000);
    
    // Fallback: search by tool name text
    if (!toolClicked) {
      log('Fallback: searching by tool name text');
      toolClicked = await evaluate((name) => {
        const items = Array.from(document.querySelectorAll('.tool-item'));
        for (const item of items) {
          const nameEl = item.querySelector('.tool-name');
          if (nameEl?.textContent?.trim() === name) {
            item.click();
            return true;
          }
        }
        return false;
      }, toolName);
    }
    
    if (!toolClicked) {
      throw new Error(`Tool "${toolName}" (ID: ${toolId}) not found`);
    }
    
    log('Tool selected successfully');
    await page.waitForTimeout(800); // Give more time for tool to load and Monaco to initialize
    
    // Verify correct tool is selected by checking the tool title
    const actualToolTitle = await evaluate(() => {
      const titleEl = document.getElementById('tool-title');
      return titleEl?.textContent || '';
    });
    log('Tool title:', actualToolTitle);
    
    // If wrong tool is selected, try clicking again
    if (actualToolTitle !== toolName) {
      log(`WARNING: Wrong tool selected! Expected "${toolName}", got "${actualToolTitle}". Retrying...`);
      // Try clicking the tool again with force
      const retryClicked = await evaluate((params) => {
        const { id, name } = params;
        const item = document.querySelector(`.tool-item[data-tool-id="${id}"]`);
        if (item) {
          item.scrollIntoView({ behavior: 'smooth', block: 'center' });
          item.click();
          return true;
        }
        // Fallback to name search
        const items = Array.from(document.querySelectorAll('.tool-item'));
        for (const it of items) {
          const nameEl = it.querySelector('.tool-name');
          if (nameEl?.textContent?.trim() === name) {
            it.scrollIntoView({ behavior: 'smooth', block: 'center' });
            it.click();
            return true;
          }
        }
        return false;
      }, { id: toolId, name: toolName });
      
      if (!retryClicked) {
        throw new Error(`Failed to select tool "${toolName}" even after retry`);
      }
      
      await page.waitForTimeout(800);
      
      // Verify again
      const retryToolTitle = await evaluate(() => {
        const titleEl = document.getElementById('tool-title');
        return titleEl?.textContent || '';
      });
      log('Tool title after retry:', retryToolTitle);
      
      if (retryToolTitle !== toolName) {
        throw new Error(`Wrong tool selected: expected "${toolName}", got "${retryToolTitle}"`);
      }
    }
    
    // Wait for Monaco editor divs to be created by the app (they're injected dynamically when tool loads)
    log('Waiting for Monaco containers to be created...');
    let containersReady = false;
    for (let i = 0; i < 10; i++) {
      const hasContainers = await evaluate(() => {
        return document.getElementById('monaco-input') !== null &&
               document.getElementById('monaco-output') !== null;
      });
      if (hasContainers) {
        containersReady = true;
        log('Monaco containers created after', (i + 1) * 300, 'ms');
        break;
      }
      await page.waitForTimeout(300);
    }
    
    if (!containersReady) {
      log('WARNING: Monaco container divs never created');
    }
    
    // Now wait for Monaco API to be ready
    log('Waiting for Monaco API...');
    let monacoReady = false;
    for (let i = 0; i < 15; i++) {
      const result = await evaluate(() => {
        return {
          hasMonaco: window.__monaco_input_editor !== undefined && 
                     window.__monaco_input_editor !== null &&
                     typeof window.__monaco_input_editor.setValue === 'function',
          monacoGlobal: typeof window.monaco,
          requireJS: typeof window.require
        };
      });
      
      if (result.hasMonaco) {
        monacoReady = true;
        log('Monaco API ready after', (i + 1) * 400, 'ms');
        break;
      }
      
      if (i === 3 && !result.hasMonaco) {
        log('Monaco loading status:', result);
      }
      
      await page.waitForTimeout(400);
    }
    
    if (!monacoReady) {
      log('WARNING: Monaco API never became ready after 6 seconds');
      // Check for JS errors on page
      const pageErrors = await evaluate(() => {
        return {
          location: window.location.href,
          monacoGlobal: typeof window.monaco,
          amdRequire: typeof window.require,
          loadError: window.monacoLoadError || null,
          hasMonacoInput: !!document.getElementById('monaco-input'),
          hasMonacoOutput: !!document.getElementById('monaco-output')
        };
      });
      log('Page state:', pageErrors);
    }
    
    // Check if Monaco is ready (non-blocking check)
    const monacoInfo = await evaluate(() => {
      const monacoInputDiv = document.getElementById('monaco-input');
      const monacoOutputDiv = document.getElementById('monaco-output');
      const monacoEditorDivs = document.querySelectorAll('.monaco-editor');
      
      return {
        hasMonacoInputAPI: typeof window.__monaco_input_editor !== 'undefined' && window.__monaco_input_editor !== null,
        hasMonacoOutputAPI: typeof window.__monaco_output_editor !== 'undefined' && window.__monaco_output_editor !== null,
        hasSetValue: typeof window.__monaco_input_editor?.setValue === 'function',
        hasGetValue: typeof window.__monaco_input_editor?.getValue === 'function',
        currentInputValue: window.__monaco_input_editor?.getValue?.() || null,
        currentOutputValue: window.__monaco_output_editor?.getValue?.() || null,
        hasMonacoInputDiv: !!monacoInputDiv,
        hasMonacoOutputDiv: !!monacoOutputDiv,
        monacoEditorCount: monacoEditorDivs.length,
        monacoGlobal: typeof window.monaco
      };
    });
    log('Monaco status:', monacoInfo);
    
    // Clear input thoroughly
    await clearInput();
    await page.waitForTimeout(100);
    
    // Set input if provided
    if (inputText) {
      await safeType('#monaco-input, #input-editor, #input', inputText);
      await page.waitForTimeout(100);
      
      // Verify input was set correctly via Monaco API
      const actualInput = await evaluate(() => {
        return window.__monaco_input_editor?.getValue?.() || '';
      });
      log('Input set, expected:', JSON.stringify(inputText), 'actual:', JSON.stringify(actualInput));
      
      if (actualInput !== inputText) {
        log('WARNING: Input mismatch! Retrying...');
        // Retry once
        await evaluate((t) => {
          if (window.__monaco_input_editor?.setValue) {
            window.__monaco_input_editor.setValue(t);
          }
        }, inputText);
        await page.waitForTimeout(100);
        
        const retryInput = await evaluate(() => 
          window.__monaco_input_editor?.getValue?.() || ''
        );
        log('After retry, actual:', JSON.stringify(retryInput));
      }
    }

    // Tool is already selected, now clear output before running
    await evaluate(() => {
      if (window.__monaco_output_editor?.setValue) {
        window.__monaco_output_editor.setValue('');
      }
    });
    log('Output cleared before run');

    // Click run button
    const runClicked = await safeClick('#run-tool-btn');
    if (!runClicked) {
      await evaluate(() => document.getElementById('run-tool-btn')?.click());
    }
    log('Run button clicked');

    // Wait for completion using waitForFunction (more efficient than polling)
    if (typeof page.waitForFunction === 'function') {
      try {
        await page.waitForFunction(
          () => {
            const btn = document.getElementById('run-tool-btn');
            return !btn || !btn.disabled;
          },
          { timeout: 8000 }
        );
        log('Run button re-enabled');
      } catch (e) {
        log('Wait for run button timeout');
        await page.waitForTimeout(400);
      }
    } else {
      await page.waitForTimeout(400);
    }
    
    // Additional wait for output to be populated
    await page.waitForTimeout(300);

    // Read and return output
    return await readOutput();
  } catch (e) {
    log('runTool error', e?.message);
    return '';
  }
}

// Export factory function
module.exports = function makeRunTool(page) {
  return async function runToolBound(toolName, inputText = '') {
    return runTool(page, toolName, inputText);
  };
};
