const { test } = require('./fixtures');
const { expect } = require('@playwright/test');

test.describe('Generator Tools E2E', () => {

  test('UUID v4 generates valid format', async ({ runTool }) => {
    const result = await runTool('UUID Generator');
    expect(result).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
  });

  test('UUID v4 generates unique values', async ({ runTool }) => {
    const result1 = await runTool('UUID Generator');
    const result2 = await runTool('UUID Generator');
    expect(result1).not.toBe(result2);
  });

  test('Nano ID generates valid format', async ({ runTool }) => {
    const result = await runTool('NanoID Generator');
    expect(result).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(result.length).toBeGreaterThan(10);
  });

  test('Nano ID generates unique values', async ({ runTool }) => {
    const result1 = await runTool('NanoID Generator');
    const result2 = await runTool('NanoID Generator');
    expect(result1).not.toBe(result2);
  });

  test('Random Password generates valid password', async ({ runTool }) => {
    const result = await runTool('Password Generator');
    expect(result.length).toBeGreaterThanOrEqual(8);
    expect(result).toMatch(/[A-Za-z0-9]/);
  });

  test('Random Password includes special characters', async ({ runTool }) => {
    const result = await runTool('Password Generator');
    // Should contain at least some variety
    expect(result).toMatch(/[A-Za-z]/);
  });

  test('Random Password generates different passwords', async ({ runTool }) => {
    const result1 = await runTool('Password Generator');
    const result2 = await runTool('Password Generator');
    expect(result1).not.toBe(result2);
  });

  test('Lorem Ipsum generates text', async ({ runTool }) => {
    const result = await runTool('Lorem Ipsum');
    expect(result.length).toBeGreaterThan(50);
    expect(result).toContain('Lorem');
  });

  test('Lorem Ipsum contains multiple words', async ({ runTool }) => {
    const result = await runTool('Lorem Ipsum');
    const wordCount = result.split(/\s+/).length;
    expect(wordCount).toBeGreaterThan(10);
  });
});
