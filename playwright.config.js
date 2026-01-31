// Playwright configuration for running E2E tests under tests/e2e
const { defineConfig } = require('@playwright/test');
process.env.TEST_VERBOSE= true,

module.exports = defineConfig({
  testDir: './tests/e2e',
  timeout: 30000,
  expect: { timeout: 5000 },
  
  // Enable parallel test execution with worker-scoped fixtures
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  
  // Increase workers for better parallelization
  workers: process.env.CI ? 2 : 4,
  
  reporter: [
    ['list'],
    ['html', { open: 'never' }]
  ],
  
  use: {
    headless: true,
    viewport: { width: 1280, height: 800 },
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  
  projects: [
    {
      name: 'dev2lz-e2e',
      testMatch: '**/*.spec.js',
      testIgnore: ['**/fixtures.js', '**/helpers/**', '**/debug.spec.js'],
    },
  ],
});
