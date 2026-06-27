const { test } = require('./fixtures');
const { expect } = require('@playwright/test');

test.describe('Whitespace Tools E2E', () => {

  test('Trim (both sides) sides removes leading spaces', async ({ runTool }) => {
    const result = await runTool('Trim (both sides)', '   Hello World   ');
    expect(result).not.toMatch(/^\s+/);
    expect(result).not.toMatch(/\s+$/);
    expect(result).toContain('Hello World');
  });

  test('Trim (both sides) sides removes trailing spaces', async ({ runTool }) => {
    const result = await runTool('Trim (both sides)', 'Hello World   ');
    expect(result).toMatch(/^Hello/);
    expect(result).toMatch(/World$/);
    expect(result).not.toMatch(/\s$/);
  });

  test('Trim start removes leading spaces only', async ({ runTool }) => {
    const result = await runTool('Trim start', '   Hello World   ');
    expect(result).toMatch(/^Hello World/);
    expect(result).not.toMatch(/^\s/);
  });

  test('Trim end removes trailing spaces only', async ({ runTool }) => {
    const result = await runTool('Trim end', '   Hello World   ');
    expect(result).toMatch(/World$/);
    expect(result).not.toMatch(/\s$/);
  });

  test('Normalize spaces converts multiple to single', async ({ runTool }) => {
    const result = await runTool('Normalize spaces', 'Hello    World   Test');
    expect(result).toBe('Hello World Test');
  });

  test('Normalize spaces handles tabs', async ({ runTool }) => {
    const result = await runTool('Normalize spaces', 'Hello\t\tWorld');
    expect(result).not.toMatch(/\t\t/);
  });

  test('Remove all spaces strips all whitespace', async ({ runTool }) => {
    const result = await runTool('Remove all spaces', 'Hello World Test');
    expect(result).toBe('HelloWorldTest');
  });

  test('Remove all spaces handles tabs', async ({ runTool }) => {
    const result = await runTool('Remove all spaces', 'Hello\tWorld');
    expect(result).toBe('HelloWorld');
  });

  test('Tabs → spaces converts tabs', async ({ runTool }) => {
    const result = await runTool('Tabs → spaces', 'Hello\tWorld\tTest', { tabWidth: 2 });
    expect(result).toBe('Hello World Test');
  });

  test('Spaces → tabs converts spaces', async ({ runTool }) => {
    const result = await runTool('Spaces → tabs', 'Hello  World  Test');
    expect(result).toBe('Hello\tWorld\tTest');
  });

  test('Newlines → spaces removes line breaks', async ({ runTool }) => {
    const result = await runTool('Newlines → spaces', 'Hello\nWorld\nTest');
    expect(result).not.toContain('\n');
    expect(result).toContain('Hello');
    expect(result).toContain('World');
    expect(result).toContain('Test');
  });

  test('Normalize line endings LF', async ({ runTool }) => {
    const result = await runTool('Normalize line endings', 'Line1\r\nLine2\nLine3');
    expect(result).toContain('Line1');
    expect(result).toContain('Line2');
    expect(result).toContain('Line3');
    expect(result).not.toContain('\r');
  });

  test('Trim handles multiline', async ({ runTool }) => {
    const result = await runTool('Trim (both sides)', '  Line1  \n  Line2  ');
    expect(result).not.toMatch(/^\s+/);
    expect(result).not.toMatch(/\s+$/);
  });

  test('Normalize spaces preserves single spaces', async ({ runTool }) => {
    const result = await runTool('Normalize spaces', 'Hello World');
    expect(result).toBe('Hello World');
  });

  test('Remove all spaces handles empty input', async ({ runTool }) => {
    const result = await runTool('Remove all spaces', '     ');
    expect(result).toBe('');
  });

  test('Tabs → spaces handles mixed content', async ({ runTool }) => {
    const result = await runTool('Tabs → spaces', 'def func():\n\treturn True');
    expect(result).not.toContain('\t');
    expect(result).toContain('def func()');
    expect(result).toContain('return True');
  });

  test('Trim start preserves internal spaces', async ({ runTool }) => {
    const result = await runTool('Trim start', '   Hello  World');
    expect(result).toContain('Hello  World');
  });

  test('Trim end preserves internal spaces', async ({ runTool }) => {
    const result = await runTool('Trim end', 'Hello  World   ');
    expect(result).toContain('Hello  World');
  });

  test('Normalize spaces handles newlines', async ({ runTool }) => {
    const result = await runTool('Normalize spaces', 'Line1\n\n\nLine2');
    expect(result).toContain('Line1');
    expect(result).toContain('Line2');
  });
});
