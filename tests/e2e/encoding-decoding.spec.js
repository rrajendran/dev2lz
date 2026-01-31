const { test } = require('./fixtures');
const { expect } = require('@playwright/test');

test.describe('Encoding & Decoding Tools E2E', () => {

  test('Base64 Encode basic text', async ({ runTool }) => {
    const result = await runTool('Base64 Encode', 'Hello World');
    expect(result).toBe('SGVsbG8gV29ybGQ=');
  });

  test('Base64 Decode basic text', async ({ runTool }) => {
    const result = await runTool('Base64 Decode', 'SGVsbG8gV29ybGQ=');
    expect(result).toBe('Hello World');
  });

  test('Base64 Encode with special characters', async ({ runTool }) => {
    const result = await runTool('Base64 Encode', 'Test@123!');
    expect(result).toMatch(/^[A-Za-z0-9+/]+=*$/);
  });

  test('Base64 roundtrip preserves data', async ({ runTool }) => {
    const encoded = await runTool('Base64 Encode', 'Test Message 123');
    const decoded = await runTool('Base64 Decode', encoded);
    expect(decoded).toBe('Test Message 123');
  });

  test('URL Encode special characters', async ({ runTool }) => {
    const result = await runTool('URL Encode', 'Hello World & Test');
    expect(result).toContain('%20');
    expect(result).toContain('%26');
  });

  test('URL Decode encoded text', async ({ runTool }) => {
    const result = await runTool('URL Decode', 'Hello%20World%26Test');
    expect(result).toContain('Hello World');
    expect(result).toContain('&');
  });

  test('URL Encode email address', async ({ runTool }) => {
    const result = await runTool('URL Encode', 'test@example.com');
    expect(result).toContain('%40');
  });

  test('URL roundtrip preserves data', async ({ runTool }) => {
    const encoded = await runTool('URL Encode', 'Test & Example?query=value');
    const decoded = await runTool('URL Decode', encoded);
    expect(decoded).toBe('Test & Example?query=value');
  });

  test('HTML Encode basic entities', async ({ runTool }) => {
    const result = await runTool('HTML Encode', '<div>Hello & "World"</div>');
    expect(result).toMatch(/&lt;|&#x3C;/);
    expect(result).toMatch(/&gt;|&#x3E;/);
    expect(result).toMatch(/&amp;|&#x26;/);
  });

  test('HTML Decode named entities', async ({ runTool }) => {
    const result = await runTool('HTML Decode', '&lt;div&gt;Hello &amp; World&lt;/div&gt;');
    expect(result).toBe('<div>Hello & World</div>');
  });

  test('HTML Encode quotes', async ({ runTool }) => {
    const result = await runTool('HTML Encode', 'Say "Hello"');
    expect(result).toMatch(/&quot;|&#x22;/);
  });

  test('HTML roundtrip preserves content', async ({ runTool }) => {
    const encoded = await runTool('HTML Encode', '<script>alert("test")</script>');
    const decoded = await runTool('HTML Decode', encoded);
    expect(decoded).toContain('<script>');
    expect(decoded).toContain('alert');
  });

  test('Unicode Escape converts characters', async ({ runTool }) => {
    const result = await runTool('Unicode Escape', 'Hello');
    expect(result).toMatch(/\\u/);
  });

  test('Unicode Unescape converts back', async ({ runTool }) => {
    const result = await runTool('Unicode Unescape', '\\u0048\\u0065\\u006c\\u006c\\u006f');
    expect(result).toBe('Hello');
  });

  test('Unicode handles emoji', async ({ runTool }) => {
    const result = await runTool('Unicode Escape', '😀');
    expect(result).toMatch(/\\u/);
  });

  test('Base64 handles empty input', async ({ runTool }) => {
    const result = await runTool('Base64 Encode', '');
    expect(result).toBe('');
  });

  test('URL Encode handles symbols', async ({ runTool }) => {
    const result = await runTool('URL Encode', '#section?key=value');
    expect(result).toContain('%23');
    expect(result).toContain('%3F');
    expect(result).toContain('%3D');
  });

  test('HTML Encode handles apostrophe', async ({ runTool }) => {
    const result = await runTool('HTML Encode', "It's a test");
    expect(result).toMatch(/&#x27;|&apos;|'/);
  });

  test('Base64 handles multiline', async ({ runTool }) => {
    const result = await runTool('Base64 Encode', 'Line1\nLine2\nLine3');
    expect(result).toMatch(/^[A-Za-z0-9+/]+=*$/);
  });
});
