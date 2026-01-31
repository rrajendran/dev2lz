const { test } = require('./fixtures');
const { expect } = require('@playwright/test');

test.describe('Case Conversion Tools E2E', () => {
  test('Lowercase conversion', async ({ runTool }) => {
    const result = await runTool('Lowercase', 'Hello WORLD 123');
    expect(result).toBe('hello world 123');
  });

  test('Uppercase conversion', async ({ runTool }) => {
    const result = await runTool('Uppercase', 'Hello World 123');
    expect(result).toBe('HELLO WORLD 123');
  });

  test('Sentence case conversion', async ({ runTool }) => {
    const result = await runTool('Sentence case', 'hello world. another sentence.');
    expect(result).toMatch(/^Hello world/);
  });

  test('Capitalized case conversion', async ({ runTool }) => {
    const result = await runTool('Capitalized case', 'hello world');
    expect(result).toBe('Hello world');
  });

  test('Title Case conversion', async ({ runTool }) => {
    const result = await runTool('Title Case', 'the quick brown fox');
    expect(result).toBe('The Quick Brown Fox');
  });

  test('camelCase conversion', async ({ runTool }) => {
    const result = await runTool('camelCase', 'hello world example');
    expect(result).toBe('helloWorldExample');
  });

  test('PascalCase conversion', async ({ runTool }) => {
    const result = await runTool('PascalCase', 'hello world example');
    expect(result).toBe('HelloWorldExample');
  });

  test('snake_case conversion', async ({ runTool }) => {
    const result = await runTool('Snake Case', 'Hello World Example');
    expect(result).toBe('hello_world_example');
  });

  test('SCREAMING_SNAKE_CASE conversion', async ({ runTool }) => {
    const result = await runTool('SCREAMING_SNAKE_CASE', 'Hello World Example');
    expect(result).toBe('HELLO_WORLD_EXAMPLE');
  });

  test('kebab-case conversion', async ({ runTool }) => {
    const result = await runTool('kebab-case', 'Hello World Example');
    expect(result).toBe('hello-world-example');
  });

  test('Train-Case conversion', async ({ runTool }) => {
    const result = await runTool('Train-Case', 'hello world example');
    expect(result).toBe('Hello-World-Example');
  });

  test('dot.case conversion', async ({ runTool }) => {
    const result = await runTool('dot.case', 'Hello World Example');
    expect(result).toBe('hello.world.example');
  });

  test('camelCase handles hyphens', async ({ runTool }) => {
    const result = await runTool('camelCase', 'hello-world-test');
    expect(result).toBe('helloWorldTest');
  });

  test('snake_case handles mixed input', async ({ runTool }) => {
    const result = await runTool('Snake Case', 'HelloWorld-TestCase');
    expect(result).toMatch(/hello.*world.*test.*case/i);
  });

  test('Title Case handles prepositions', async ({ runTool }) => {
    const result = await runTool('Title Case', 'the lord of the rings');
    expect(result).toContain('The');
    expect(result).toContain('Lord');
  });

  test('PascalCase handles numbers', async ({ runTool }) => {
    const result = await runTool('PascalCase', 'version 2 test');
    expect(result).toMatch(/Version.*2.*Test/);
  });

  test('kebab-case handles special characters', async ({ runTool }) => {
    const result = await runTool('kebab-case', 'Hello@World#Test');
    expect(result).toMatch(/hello.*world.*test/);
  });

  test('Empty input returns empty output', async ({ runTool }) => {
    const result = await runTool('Lowercase', '');
    expect(result).toBe('');
  });

  test('Uppercase preserves numbers and symbols', async ({ runTool }) => {
    const result = await runTool('Uppercase', 'test-123_abc@example.com');
    expect(result).toBe('TEST-123_ABC@EXAMPLE.COM');
  });

  test('Capitalized case capitalizes each line and preserves newlines', async ({ runTool }) => {
    const result = await runTool('Capitalized case', 'hello world\nanother line');
    expect(result).toContain('Hello world');
    expect(result).toContain('\n');
    expect(result).toContain('Another line');
  });

  test('Title Case preserves newlines and tabs', async ({ runTool }) => {
    const result = await runTool('Title Case', 'hello\tworld\nfoo\tbar');
    expect(result).toContain('Hello\tWorld');
    expect(result).toContain('\n');
    expect(result).toContain('Foo\tBar');
  });

  test('camelCase preserves tabs', async ({ runTool }) => {
    const result = await runTool('camelCase', 'hello  world');
    expect(result).toContain('helloWorld');
  });

  test('snake_case preserves newlines', async ({ runTool }) => {
    const result = await runTool('Snake Case', 'hello world\nfoo bar');
    expect(result).toContain('hello_world');
    expect(result).toContain('\n');
    expect(result).toContain('foo_bar');
  });
  
  test.afterEach(async ({ window }, testInfo) => {
    // Capture screenshot on failure
    if (testInfo.status === 'failed' || testInfo.status === 'timedOut') {
      try {
        const screenshotPath = testInfo.outputPath(`failure-${Date.now()}.png`);
        await window.screenshot({ path: screenshotPath, fullPage: true });
        console.log(`📸 Screenshot saved: ${screenshotPath}`);
      } catch (e) {
        console.error('Failed to capture screenshot:', e.message);
      }
    }

    // Ensure editors are cleared between tests and UI is idle
    try {
      if (!window) return;
      await window.click('#clear-btn');
      await window.waitForFunction(() => {
        const el = document.getElementById('run-tool-btn');
        return el && !el.disabled;
      }, null, { timeout: 5000 });
    } catch (e) {
      // ignore
    }
  });
});
