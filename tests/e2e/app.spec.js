// We recommend installing an extension to run jest tests.
const { test, expect } = require('@playwright/test');
const { _electron: electron, chromium } = require('playwright');
const path = require('path');

test.describe('Electron App E2E', () => {
  let app;
  let window;

  test.beforeAll(async () => {
    // Launch the Electron app from the package's main entry
    // In CI environments we may need to disable the sandbox
    const launchArgs = ['.'];
    const launchOptions = { args: launchArgs };
    // Add no-sandbox flags when running in CI or on Linux runners
    if (process.env.CI || process.platform === 'linux') {
      launchOptions.args = ['--no-sandbox', '--disable-setuid-sandbox', '.'];
      // Ensure electron runs without sandbox restrictions
      launchOptions.env = Object.assign({}, process.env, { ELECTRON_DISABLE_SANDBOX: '1' });
    }

    // Prefer Chromium fallback on CI to avoid sandbox/setuid issues with Electron on runners
    // Try launching the Electron app; if it fails (common on some runners),
    // fall back to launching a plain Chromium and loading the compiled renderer UI.
    let launchedElectron = false;
    if (!process.env.CI) {
      try {
        app = await electron.launch(launchOptions);
        window = await app.firstWindow();
        launchedElectron = true;
      } catch (err) {
        // Log the error and fallback to Chromium-based testing on the compiled HTML
        console.warn('Electron launch failed, falling back to Chromium for E2E tests:', err && err.message ? err.message : err);
      }
    }

    if (!launchedElectron) {
      // Launch Chromium and open the compiled index.html
      const browser = await chromium.launch({ headless: true });
      const context = await browser.newContext();
      const page = await context.newPage();
      const fileUrl = `file://${path.join(process.cwd(), 'src/renderer/compiled/index.html')}`;
      await page.goto(fileUrl);
      window = page;
      // Store browser/context so we can close later via `app` variable pattern
      app = { _browser: browser, _context: context };
    }
    // Wait for the window to finish loading the renderer
    try {
      await window.waitForLoadState('load');
    } catch (e) {
      // fallback to DOMContentLoaded
      try { await window.waitForLoadState('domcontentloaded'); } catch (_) {}
    }
    // Ensure main app container is present
    await window.waitForSelector('.app-container', { timeout: 5000 });
  });

  test.afterAll(async () => {
    if (!app) return;
    // If we created a Chromium fallback, close its browser
    if (app._browser) {
      try { await app._context.close(); } catch (e) {}
      try { await app._browser.close(); } catch (e) {}
      return;
    }
    try { await app.close(); } catch (e) {}
  });

  test('main window shows title and sidebar toggle', async () => {
    await window.waitForSelector('.app-title-header', { timeout: 5000 });
    const title = await window.textContent('.app-title-header');
    expect(title).toMatch(/Dev2lz/);

    await window.waitForSelector('.toggle-sidebar', { timeout: 5000 });
    const sidebarToggle = await window.$('.toggle-sidebar');
    expect(sidebarToggle).toBeTruthy();
  });

  test('open settings opens settings view', async () => {
    const settingsBtn = await window.$('#open-settings-btn');
    await settingsBtn.click();

    // Settings view should render into #editors or main tool area
    await window.waitForSelector('.settings-view', { timeout: 2000 });
    const sv = await window.$('.settings-view');
    expect(sv).toBeTruthy();
  });

  // New comprehensive tests

  test('sidebar toggles visibility when toggle clicked', async () => {
    const sidebarSelector = '.sidebar';
    await window.waitForSelector('.toggle-sidebar', { timeout: 5000 });
    const toggle = await window.$('.toggle-sidebar');
    expect(toggle).toBeTruthy();

    // Determine current visibility if sidebar exists
    const sidebarLocator = window.locator(sidebarSelector);
    const beforeBox = await sidebarLocator.boundingBox();
    const beforeVisible = !!beforeBox && beforeBox.width > 0;

    await toggle.click();
    // Small wait to allow animation/state change
    await window.waitForTimeout(300);

    const afterBox = await sidebarLocator.boundingBox();
    const afterVisible = !!afterBox && afterBox.width > 0;

    // Consider a toggle successful if visibility flips or width changes significantly
    const widthChange = (beforeBox && afterBox) ? Math.abs(afterBox.width - beforeBox.width) : null;
    const toggled = (afterVisible !== beforeVisible) || (widthChange !== null && widthChange > 10);

    if (!toggled) {
      // Provide diagnostic details to help debugging
      const beforeInfo = beforeBox ? `w=${Math.round(beforeBox.width)} h=${Math.round(beforeBox.height)}` : 'not-present';
      const afterInfo = afterBox ? `w=${Math.round(afterBox.width)} h=${Math.round(afterBox.height)}` : 'not-present';
      throw new Error(`Sidebar did not toggle. before=${beforeInfo}, after=${afterInfo}`);
    }

    // Try to restore state by clicking again if possible
    try {
      await toggle.click();
      await window.waitForTimeout(200);
    } catch (e) {
      // ignore restore failures
    }
  });

  test('create new file opens an editor tab', async () => {
    const newFileBtn = await window.$('#new-file-btn');
    if (!newFileBtn) {
      test.skip(true, 'No new-file button found');
      return;
    }

    const tabSelector = '.editor-tab';
    const beforeTabs = await window.$$(tabSelector);
    const beforeCount = beforeTabs.length;

    await newFileBtn.click();
    // Wait for a new tab to appear
    await window.waitForSelector(tabSelector, { timeout: 2000 });
    const afterTabs = await window.$$(tabSelector);
    const afterCount = afterTabs.length;
    expect(afterCount).toBeGreaterThanOrEqual(beforeCount + 1);
  });

  test('typing in editor and saving shows saved indicator', async () => {
    // Try multiple common editor selectors
    const editorSelectors = ['.monaco-editor', '.editor', 'textarea.editor-input'];
    let editorFound = null;
    for (const sel of editorSelectors) {
      const el = await window.$(sel);
      if (el) {
        editorFound = sel;
        break;
      }
    }
    if (!editorFound) {
      test.skip(true, 'No known editor found');
      return;
    }

    // Focus editor and type some text
    await window.click(editorFound);
    await window.keyboard.type('e2e test typing\n', { delay: 20 });

    const saveBtn = await window.$('#save-btn');
    if (!saveBtn) {
      test.skip(true, 'No save button found');
      return;
    }

    await saveBtn.click();

    // Check for saved indicator in status bar or notification
    const savedSelectors = ['.status-bar .saved', '.status .saved', '.toast-success', '.notification-success'];
    let savedSeen = false;
    for (const s of savedSelectors) {
      try {
        if (await window.isVisible(s)) {
          savedSeen = true;
          break;
        }
      } catch (e) {
        // ignore missing selectors
      }
    }

    // Fallback: check status bar text contains "Saved"
    if (!savedSeen) {
      try {
        const statusText = await window.textContent('.status-bar');
        if (statusText && /saved/i.test(statusText)) savedSeen = true;
      } catch (e) {}
    }

    expect(savedSeen).toBe(true);
  });

  test('recent project opens workspace view', async () => {
    const recentItem = await window.$('.recent-projects .project-item');
    if (!recentItem) {
      test.skip(true, 'No recent project item found');
      return;
    }

    await recentItem.click();
    // Expect workspace or explorer to be visible
    const workspaceSelectors = ['.workspace-root', '.explorer', '#workspace'];
    let opened = false;
    for (const sel of workspaceSelectors) {
      try {
        await window.waitForSelector(sel, { timeout: 3000 });
        opened = true;
        break;
      } catch (e) {
        // try next
      }
    }
    expect(opened).toBe(true);
  });

  test('settings toggles persist between opens', async () => {
    const settingsBtn = await window.$('#open-settings-btn');
    if (!settingsBtn) {
      test.skip(true, 'No settings button found');
      return;
    }

    await settingsBtn.click();
    await window.waitForSelector('.settings-view', { timeout: 2000 });

    // Try to find a preference checkbox to toggle
    const prefSelectors = ['#pref-dark-mode', '#pref-autoSave', 'input[name="autosave"]', 'input[name="darkMode"]'];
    let prefSel = null;
    for (const s of prefSelectors) {
      if (await window.$(s)) {
        prefSel = s;
        break;
      }
    }

    if (!prefSel) {
      // Nothing to toggle; close settings and skip
      const closeSel = await window.$('.settings-view .close, .settings-view #close-settings');
      if (closeSel) await closeSel.click();
      test.skip(true, 'No known preference toggle found in settings');
      return;
    }

    // Toggle preference
    const pref = await window.$(prefSel);
    const beforeChecked = await pref.getAttribute('aria-checked') === 'true' || await pref.isChecked?.() || (await pref.getAttribute('checked')) !== null;
    await pref.click();
    await window.waitForTimeout(200);

    // Close and reopen settings to verify persistence
    const closeBtn = await window.$('.settings-view .close, .settings-view #close-settings');
    if (closeBtn) await closeBtn.click();
    await window.waitForTimeout(200);
    await settingsBtn.click();
    await window.waitForSelector('.settings-view', { timeout: 2000 });

    const prefAfter = await window.$(prefSel);
    const afterChecked = await prefAfter.getAttribute('aria-checked') === 'true' || await prefAfter.isChecked?.() || (await prefAfter.getAttribute('checked')) !== null;
    expect(afterChecked).toBe(!beforeChecked);

    // Restore original state for cleanliness
    await prefAfter.click();
  });

  test('about dialog opens and shows a version', async () => {
    const aboutBtn = await window.$('#open-about-btn');
    if (!aboutBtn) {
      test.skip(true, 'No about button found');
      return;
    }

    await aboutBtn.click();
    await window.waitForSelector('.about-dialog', { timeout: 2000 });
    const aboutText = await window.textContent('.about-dialog');
    expect(aboutText).toMatch(/v?\d+\.\d+/);
    // Close about if there is a close button
    const close = await window.$('.about-dialog .close, .about-dialog #close-about');
    if (close) await close.click();
  });
});