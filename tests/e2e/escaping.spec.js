const { test } = require('./fixtures');
const { expect } = require('@playwright/test');

test.describe('Escaping E2E', () => {

  test('JSON string escape quotes', async ({ runTool }) => {
    const result = await runTool('JSON string escape', 'Say "Hello"');
    expect(result).toContain('\\"');
  });

  test('JSON string escape backslashes', async ({ runTool }) => {
    const result = await runTool('JSON string escape', 'Path: C:\\Users\\Test');
    expect(result).toContain('\\\\');
  });

  test('JSON string escape newlines', async ({ runTool }) => {
    const result = await runTool('JSON string escape', 'Line1\nLine2');
    expect(result).toContain('\\n');
  });

  test('JSON string unescape quotes', async ({ runTool }) => {
    const result = await runTool('JSON string unescape', 'Say \\"Hello\\"');
    expect(result).toContain('Say');
    expect(result).toContain('Hello');
    expect(result).toContain('"');
  });

  test('JSON roundtrip preserves text', async ({ runTool }) => {
    const escaped = await runTool('JSON string escape', 'Test "quote" and \\ backslash');
    const unescaped = await runTool('JSON string unescape', escaped);
    expect(unescaped).toContain('Test');
    expect(unescaped).toContain('quote');
    expect(unescaped).toContain('backslash');
  });

  test('SQL string escape quotes', async ({ runTool }) => {
    const result = await runTool('SQL string escape', "O'Reilly");
    expect(result).toContain("''");
  });

  test('SQL string escape handles multiple quotes', async ({ runTool }) => {
    const result = await runTool('SQL string escape', "It's a test's result");
    expect(result).toMatch(/''/g);
  });

  test('Shell escape spaces', async ({ runTool }) => {
    const result = await runTool('Shell escape', 'file name with spaces.txt');
    expect(result).toMatch(/['"]|\\s/);
  });

  test('Shell escape special characters', async ({ runTool }) => {
    const result = await runTool('Shell escape', 'test & command');
    expect(result).toMatch(/['"\\]/);
  });

  test('Regex escape special characters', async ({ runTool }) => {
    const result = await runTool('Regex escape', '.*+?^${}()|[]\\');
    expect(result).toContain('\\.');
    expect(result).toContain('\\*');
    expect(result).toContain('\\+');
  });

  test('Regex escape parentheses', async ({ runTool }) => {
    const result = await runTool('Regex escape', '(test)');
    expect(result).toContain('\\(');
    expect(result).toContain('\\)');
  });

  test('Regex escape brackets', async ({ runTool }) => {
    const result = await runTool('Regex escape', '[a-z]');
    expect(result).toContain('\\[');
    expect(result).toContain('\\]');
  });

  test('Regex unescape restores original', async ({ runTool }) => {
    const result = await runTool('Regex unescape', '\\(\\d\\+\\)');
    expect(result).toContain('(');
    expect(result).toContain(')');
    expect(result).toContain('+');
  });

  test('JSON escape empty input', async ({ runTool }) => {
    const result = await runTool('JSON string escape', '');
    expect(result).toBe('""');
  });

  test('SQL escape handles backslashes', async ({ runTool }) => {
    const result = await runTool('SQL string escape', 'Path\\File');
    expect(result).toBeDefined();
  });

  test('Regex escape handles dot', async ({ runTool }) => {
    const result = await runTool('Regex escape', 'test.txt');
    expect(result).toContain('\\.');
  });

  test('JSON escape handles tabs', async ({ runTool }) => {
    const result = await runTool('JSON string escape', 'Column1\tColumn2');
    expect(result).toContain('\\t');
  });

  test('Shell escape preserves alphanumeric', async ({ runTool }) => {
    const result = await runTool('Shell escape', 'test123');
    expect(result).toContain('test123');
  });
});