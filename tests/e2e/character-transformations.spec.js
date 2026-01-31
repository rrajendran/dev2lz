const { test } = require('./fixtures');
const { expect } = require('@playwright/test');

test.describe('Character Transformations E2E', () => {

  test('Reverse string reverses text', async ({ runTool }) => {
    const result = await runTool('Reverse string', 'Hello World');
    expect(result).toBe('dlroW olleH');
  });

  test('Reverse string handles empty input', async ({ runTool }) => {
    const result = await runTool('Reverse string', '');
    expect(result).toBe('');
  });

  test('Reverse string handles special characters', async ({ runTool }) => {
    const result = await runTool('Reverse string', 'Hello@123!');
    expect(result).toBe('!321@olleH');
  });

  test('Reverse string handles Unicode characters', async ({ runTool }) => {
    const result = await runTool('Reverse string', 'Hello 🌍');
    expect(result).toBe('🌍 olleH');
  });

  test('Reverse words reverses word order', async ({ runTool }) => {
    const result = await runTool('Reverse words', 'Hello World Test');
    expect(result).toBe('Test World Hello');
  });

  test('Reverse words handles single word', async ({ runTool }) => {
    const result = await runTool('Reverse words', 'Hello');
    expect(result).toBe('Hello');
  });

  test('Sort characters alphabetically', async ({ runTool }) => {
    const result = await runTool('Sort characters', 'dcba');
    expect(result).toBe('abcd');
  });

  test('Sort characters handles mixed case', async ({ runTool }) => {
    const result = await runTool('Sort characters', 'HeLLo');
    expect(result).toBe('HLLeo');
  });

  test('Remove duplicate characters', async ({ runTool }) => {
    const result = await runTool('Remove duplicate characters', 'Hello');
    expect(result).toBe('Helo');
  });

  test('Remove duplicate characters handles no duplicates', async ({ runTool }) => {
    const result = await runTool('Remove duplicate characters', 'abcd');
    expect(result).toBe('abcd');
  });

  test('Remove non-alphanumeric keeps letters and digits', async ({ runTool }) => {
    const result = await runTool('Remove non-alphanumeric', 'Hello@123!World#456');
    expect(result).toBe('Hello123World456');
  });

  test('Remove non-alphanumeric handles only special chars', async ({ runTool }) => {
    const result = await runTool('Remove non-alphanumeric', '@#$%&*');
    expect(result).toBe('');
  });

  test('Keep only digits removes non-digits', async ({ runTool }) => {
    const result = await runTool('Keep only digits', 'Hello123World456');
    expect(result).toBe('123456');
  });

  test('Keep only digits handles no digits', async ({ runTool }) => {
    const result = await runTool('Keep only digits', 'HelloWorld');
    expect(result).toBe('');
  });

  test('Keep only letters removes non-letters', async ({ runTool }) => {
    const result = await runTool('Keep only letters', 'Hello123World456');
    expect(result).toBe('HelloWorld');
  });

  test('Keep only letters handles no letters', async ({ runTool }) => {
    const result = await runTool('Keep only letters', '123456');
    expect(result).toBe('');
  });

  test('Reverse string handles multiline', async ({ runTool }) => {
    const result = await runTool('Reverse string', 'Line1\nLine2');
    expect(result).toContain('2eniL');
    expect(result).toContain('1eniL');
  });

  test('Sort characters handles numbers', async ({ runTool }) => {
    const result = await runTool('Sort characters', '3214');
    expect(result).toBe('1234');
  });

  test('Reverse words preserves punctuation', async ({ runTool }) => {
    const result = await runTool('Reverse words', 'Hello, World!');
    expect(result).toContain('World');
    expect(result).toContain('Hello');
  });

  test('Keep only digits handles negative numbers', async ({ runTool }) => {
    const result = await runTool('Keep only digits', 'Value: -123.45');
    expect(result).toBe('12345');
  });
});
