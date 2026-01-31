const { test } = require('./fixtures');
const { expect } = require('@playwright/test');

test.describe('Electron App E2E', () => {
  test('main window shows title and sidebar toggle', async ({ window }) => {
    await window.waitForSelector('.titlebar-title', { timeout: 5000 });
    const title = await window.textContent('.titlebar-title');
    expect(title).toMatch(/Dev2lz/);

    await window.waitForSelector('#sidebar-toggle', { timeout: 5000 });
    const sidebarToggle = await window.$('#sidebar-toggle');
    expect(sidebarToggle).toBeTruthy();
  });

  test('open settings opens settings view', async ({ window }) => {
    const settingsBtn = await window.$('#open-settings-btn');
    await settingsBtn.click();

    // Settings view should render into #editors or main tool area
    await window.waitForSelector('.settings-view', { timeout: 2000 });
    const sv = await window.$('.settings-view');
    expect(sv).toBeTruthy();
  });

  test('sidebar toggles visibility when toggle clicked', async ({ window }) => {
    const sidebarSelector = '#sidebar';
    await window.waitForSelector('#sidebar-toggle', { timeout: 5000 });
    
    const toggleLocator = window.locator('#sidebar-toggle');
    const sidebarLocator = window.locator(sidebarSelector);
    
    const beforeCollapsed = await sidebarLocator.evaluate(el => el.classList.contains('collapsed'));
    await toggleLocator.click({ force: true });
    await window.waitForTimeout(300);

    const afterCollapsed = await sidebarLocator.evaluate(el => el.classList.contains('collapsed'));
    
    if (beforeCollapsed === afterCollapsed) {
      throw new Error(`Sidebar did not toggle. before=${beforeCollapsed}, after=${afterCollapsed}`);
    }

    // Restore state
    try {
      await toggleLocator.click({ force: true });
      await window.waitForTimeout(200);
    } catch (e) {}
  });

  test('create new file opens an editor tab', async ({ window }) => {
    const newFileBtn = await window.$('#new-file-btn');
    if (!newFileBtn) {
      test.skip(true, 'No new-file button found');
      return;
    }

    const tabSelector = '.editor-tab';
    const beforeTabs = await window.$$(tabSelector);
    const beforeCount = beforeTabs.length;

    await newFileBtn.click();
    await window.waitForSelector(tabSelector, { timeout: 2000 });
    const afterTabs = await window.$$(tabSelector);
    const afterCount = afterTabs.length;
    expect(afterCount).toBeGreaterThanOrEqual(beforeCount + 1);
  });

  test('typing in editor and saving shows saved indicator', async ({ window }) => {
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

    await window.click(editorFound);
    await window.keyboard.type('e2e test typing\n', { delay: 20 });

    const saveBtn = await window.$('#save-btn');
    if (!saveBtn) {
      test.skip(true, 'No save button found');
      return;
    }

    await saveBtn.click();

    const savedSelectors = ['.status-bar .saved', '.status .saved', '.toast-success', '.notification-success'];
    let savedSeen = false;
    for (const s of savedSelectors) {
      try {
        if (await window.isVisible(s)) {
          savedSeen = true;
          break;
        }
      } catch (e) {}
    }

    if (!savedSeen) {
      try {
        const statusText = await window.textContent('.status-bar');
        if (statusText && /saved/i.test(statusText)) savedSeen = true;
      } catch (e) {}
    }

    expect(savedSeen).toBe(true);
  });

  test('recent project opens workspace view', async ({ window }) => {
    const recentItem = await window.$('.recent-projects .project-item');
    if (!recentItem) {
      test.skip(true, 'No recent project item found');
      return;
    }

    await recentItem.click();
    const workspaceSelectors = ['.workspace-root', '.explorer', '#workspace'];
    let opened = false;
    for (const sel of workspaceSelectors) {
      try {
        await window.waitForSelector(sel, { timeout: 3000 });
        opened = true;
        break;
      } catch (e) {}
    }
    expect(opened).toBe(true);
  });

  test('settings toggles persist between opens', async ({ window }) => {
    const settingsBtn = await window.$('#open-settings-btn');
    if (!settingsBtn) {
      test.skip(true, 'No settings button found');
      return;
    }

    await settingsBtn.click();
    await window.waitForSelector('.settings-view', { timeout: 2000 });

    const prefSelectors = ['#pref-dark-mode', '#pref-autoSave', 'input[name="autosave"]', 'input[name="darkMode"]'];
    let prefSel = null;
    for (const s of prefSelectors) {
      if (await window.$(s)) {
        prefSel = s;
        break;
      }
    }

    if (!prefSel) {
      const closeSel = await window.$('.settings-view .close, .settings-view #close-settings');
      if (closeSel) await closeSel.click();
      test.skip(true, 'No known preference toggle found in settings');
      return;
    }

    const pref = await window.$(prefSel);
    const beforeChecked = await pref.getAttribute('aria-checked') === 'true' || await pref.isChecked?.() || (await pref.getAttribute('checked')) !== null;
    await pref.click();
    await window.waitForTimeout(200);

    const closeBtn = await window.$('.settings-view .close, .settings-view #close-settings');
    if (closeBtn) await closeBtn.click();
    await window.waitForTimeout(200);
    await settingsBtn.click();
    await window.waitForSelector('.settings-view', { timeout: 2000 });

    const prefAfter = await window.$(prefSel);
    const afterChecked = await prefAfter.getAttribute('aria-checked') === 'true' || await prefAfter.isChecked?.() || (await prefAfter.getAttribute('checked')) !== null;
    expect(afterChecked).toBe(!beforeChecked);

    await prefAfter.click();
  });

  test('about dialog opens and shows a version', async ({ window }) => {
    const aboutBtn = await window.$('#open-about-btn');
    if (!aboutBtn) {
      test.skip(true, 'No about button found');
      return;
    }

    await aboutBtn.click();
    await window.waitForSelector('.about-dialog', { timeout: 2000 });
    const aboutText = await window.textContent('.about-dialog');
    expect(aboutText).toMatch(/v?\d+\.\d+/);
    const close = await window.$('.about-dialog .close, .about-dialog #close-about');
    if (close) await close.click();
  });
});