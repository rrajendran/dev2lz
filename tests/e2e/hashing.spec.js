const { test } = require('./fixtures');
const { expect } = require('@playwright/test');

test.describe('Hashing E2E', () => {

  test('MD5 generates valid hash', async ({ runTool }) => {
    const result = await runTool('MD5', 'Hello World');
    expect(result).toMatch(/^[a-f0-9]{32}$/);
  });

  test('MD5 generates consistent hash', async ({ runTool }) => {
    const result1 = await runTool('MD5', 'test');
    const result2 = await runTool('MD5', 'test');
    expect(result1).toBe(result2);
  });

  test('MD5 different input different hash', async ({ runTool }) => {
    const result1 = await runTool('MD5', 'test1');
    const result2 = await runTool('MD5', 'test2');
    expect(result1).not.toBe(result2);
  });

  test('SHA-1 generates valid hash', async ({ runTool }) => {
    const result = await runTool('SHA-1', 'Hello World');
    expect(result).toMatch(/^[a-f0-9]{40}$/);
  });

  test('SHA-1 generates consistent hash', async ({ runTool }) => {
    const result1 = await runTool('SHA-1', 'test');
    const result2 = await runTool('SHA-1', 'test');
    expect(result1).toBe(result2);
  });

  test('SHA-256 generates valid hash', async ({ runTool }) => {
    const result = await runTool('SHA-256', 'Hello World');
    expect(result).toMatch(/^[a-f0-9]{64}$/);
  });

  test('SHA-256 generates consistent hash', async ({ runTool }) => {
    const result1 = await runTool('SHA-256', 'test');
    const result2 = await runTool('SHA-256', 'test');
    expect(result1).toBe(result2);
  });

  test('SHA-512 generates valid hash', async ({ runTool }) => {
    const result = await runTool('SHA-512', 'Hello World');
    expect(result).toMatch(/^[a-f0-9]{128}$/);
  });

  test('SHA-512 generates consistent hash', async ({ runTool }) => {
    const result1 = await runTool('SHA-512', 'test');
    const result2 = await runTool('SHA-512', 'test');
    expect(result1).toBe(result2);
  });

  test('MD5 handles empty input', async ({ runTool }) => {
    const result = await runTool('MD5', '');
    expect(result).toMatch(/^[a-f0-9]{32}$/);
  });

  test('SHA-256 handles special characters', async ({ runTool }) => {
    const result = await runTool('SHA-256', 'Test@123!#$');
    expect(result).toMatch(/^[a-f0-9]{64}$/);
  });

  test('SHA-1 handles multiline', async ({ runTool }) => {
    const result = await runTool('SHA-1', 'Line1\nLine2\nLine3');
    expect(result).toMatch(/^[a-f0-9]{40}$/);
  });

  test('MD5 handles unicode', async ({ runTool }) => {
    const result = await runTool('MD5', 'Hello 世界 🌍');
    expect(result).toMatch(/^[a-f0-9]{32}$/);
  });

  test.skip('HMAC generates valid hash', async ({ runTool }) => {
    // Note: HMAC requires additional inputs (key, algorithm)
    const result = await runTool('HMAC', 'test');
    expect(result).toMatch(/^[a-f0-9]+$/);
  });

  test('SHA-512 handles long text', async ({ runTool }) => {
    const longText = 'Lorem ipsum dolor sit amet, '.repeat(100);
    const result = await runTool('SHA-512', longText);
    expect(result).toMatch(/^[a-f0-9]{128}$/);
  });

  test('Different hashing algorithms produce different results', async ({ runTool }) => {
    const md5 = await runTool('MD5', 'test');
    const sha1 = await runTool('SHA-1', 'test');
    const sha256 = await runTool('SHA-256', 'test');
    expect(md5).not.toBe(sha1);
    expect(sha1).not.toBe(sha256);
    expect(md5.length).toBe(32);
    expect(sha1.length).toBe(40);
    expect(sha256.length).toBe(64);
  });
});