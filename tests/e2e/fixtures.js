const { test: base } = require('@playwright/test');
const { _electron: electron, chromium } = require('playwright');
const path = require('path');
const makeRunTool = require('./helpers/runTool');

/**
 * Worker-scoped fixtures that launch the Electron app once per worker.
 * This allows parallel test execution while sharing the app instance within each worker.
 */
const test = base.extend({
  // Worker-scoped fixture - shared across all tests in the worker
  app: [async ({}, use) => {
    const launchArgs = ['.'];
    const launchOptions = { args: launchArgs };
    
    if (process.env.CI || process.platform === 'linux') {
      launchOptions.args = ['--no-sandbox', '--disable-setuid-sandbox', '.'];
      launchOptions.env = Object.assign({}, process.env, { ELECTRON_DISABLE_SANDBOX: '1' });
    }

    let launchedElectron = false;
    let app, window;

    // Always try Electron first (unless explicitly disabled)
    if (!process.env.FORCE_CHROMIUM) {
      try {
        console.log('🚀 Attempting to launch Electron...');
        app = await electron.launch(launchOptions);
        window = await app.firstWindow();
        app.window = window; // Store window reference
        launchedElectron = true;
        console.log('✅ Electron launched successfully');
      } catch (err) {
        console.warn('⚠️ Electron launch failed, falling back to Chromium:', err?.message || err);
        console.warn('Stack:', err?.stack);
      }
    }

    if (!launchedElectron) {
      const browser = await chromium.launch({ headless: true });
      const context = await browser.newContext();
      const page = await context.newPage();
      const fileUrl = `file://${path.join(process.cwd(), 'src/renderer/compiled/index.html')}`;
      await page.goto(fileUrl);
      window = page;
      app = { _browser: browser, _context: context, _isChromium: true, window: page };
    }

    try {
      await window.waitForLoadState('load', { timeout: 10000 });
    } catch (e) {
      try {
        await window.waitForLoadState('domcontentloaded', { timeout: 5000 });
      } catch (_) {}
    }

    await window.waitForSelector('.app-container', { timeout: 10000 });

    await use({ app, window });

    // Cleanup after all tests in this worker
    if (app._isChromium || app._browser) {
      if (app._context) await app._context.close().catch(() => {});
      if (app._browser) await app._browser.close().catch(() => {});
    } else {
      await app.close().catch(() => {});
    }
  }, { scope: 'worker' }],

  // Test-scoped fixture - gets window from worker-scoped app
  window: async ({ app }, use) => {
    await use(app.window);
  },

  // Test-scoped fixture - creates runTool helper
  runTool: async ({ window }, use) => {
    const runTool = makeRunTool(window);
    await use(runTool);
  },
});

module.exports = { test };
