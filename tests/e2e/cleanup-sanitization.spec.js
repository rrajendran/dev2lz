const { test } = require('./fixtures');
const { expect } = require('@playwright/test');

test.describe('Cleanup and Sanitization E2E', () => {

  test('Remove punctuation basic', async ({ runTool }) => {
    const result = await runTool('Remove punctuation', 'Hello, World! How are you?');
    expect(result).toBe('Hello World How are you');
  });

  test('Remove punctuation handles multiple types', async ({ runTool }) => {
    const result = await runTool('Remove punctuation', 'Test: @#$%^&*()');
    expect(result).toContain('Test');
    expect(result).not.toMatch(/[!@#$%^&*(),.?;:]/);
  });

  test('Remove punctuation preserves spaces', async ({ runTool }) => {
    const result = await runTool('Remove punctuation', 'Hello, my friend!');
    expect(result).toContain(' ');
    expect(result).toContain('Hello');
    expect(result).toContain('friend');
  });

  test('Remove emojis from text', async ({ runTool }) => {
    const result = await runTool('Remove emojis', 'Hello 😀 World 🎉');
    expect(result).toContain('Hello');
    expect(result).toContain('World');
    expect(result).not.toMatch(/😀|🎉/);
  });

  test('Remove emojis handles no emojis', async ({ runTool }) => {
    const result = await runTool('Remove emojis', 'Hello World');
    expect(result).toBe('Hello World');
  });

  test('Remove diacritics converts accented chars', async ({ runTool }) => {
    const result = await runTool('Remove diacritics', 'café résumé naïve');
    expect(result).toContain('cafe');
    expect(result).toContain('resume');
    expect(result).toContain('naive');
  });

  test('Remove diacritics handles mixed text', async ({ runTool }) => {
    const result = await runTool('Remove diacritics', 'Zürich François');
    expect(result).toMatch(/Zurich|Francois/);
  });

  test('Slugify creates URL-safe slug', async ({ runTool }) => {
    const result = await runTool('Slugify', 'Hello World Test');
    expect(result).toBe('hello-world-test');
  });

  test('Slugify handles special characters', async ({ runTool }) => {
    const result = await runTool('Slugify', 'Hello@World#Test!');
    expect(result).toMatch(/hello.*world.*test/);
    expect(result).not.toMatch(/[@#!]/);
  });

  test('Slugify handles accented characters', async ({ runTool }) => {
    const result = await runTool('Slugify', 'café résumé');
    expect(result).toMatch(/cafe.*resume/);
  });

  test('Remove punctuation empty input', async ({ runTool }) => {
    const result = await runTool('Remove punctuation', '');
    expect(result).toBe('');
  });

  test('Slugify handles numbers', async ({ runTool }) => {
    const result = await runTool('Slugify', 'Test 123 Version 2');
    expect(result).toMatch(/test.*123.*version.*2/);
  });

  test('Remove diacritics empty input', async ({ runTool }) => {
    const result = await runTool('Remove diacritics', '');
    expect(result).toBe('');
  });

  test('Slugify handles consecutive spaces', async ({ runTool }) => {
    const result = await runTool('Slugify', 'Hello    World');
    expect(result).not.toMatch(/--+/); // No consecutive dashes
  });

  test('Remove punctuation handles only punctuation', async ({ runTool }) => {
    const result = await runTool('Remove punctuation', '!@#$%^&*()');
    expect(result.trim()).toBe('');
  });
});