const stringTools = require('../../plugins/string-tools');
const converters = require('../../plugins/converters');

describe('Encoding and Decoding Tools', () => {
  describe('Base64 Encoding/Decoding', () => {
    test('should encode text to base64', async () => {
      const result = await converters.base64Encode.run({ text: 'Hello World' });
      expect(result.encoded).toBe('SGVsbG8gV29ybGQ=');
    });

    test('should decode base64 to text', async () => {
      const result = await converters.base64Decode.run({ encoded: 'SGVsbG8gV29ybGQ=' });
      expect(result.text).toBe('Hello World');
    });

    test('should handle roundtrip encoding/decoding', async () => {
      const originalText = 'Test roundtrip encoding';
      const encoded = await converters.base64Encode.run({ text: originalText });
      const decoded = await converters.base64Decode.run({ encoded: encoded.encoded });
      expect(decoded.text).toBe(originalText);
    });

    test('should handle empty string', async () => {
      const result = await converters.base64Encode.run({ text: '' });
      expect(result.encoded).toBe('');
    });
  });

  describe('URL Encoding/Decoding', () => {
    test('should encode URL', async () => {
      const result = await stringTools.urlEncode.run({ text: 'hello world & test=value' });
      expect(result.result).toBe('hello%20world%20%26%20test%3Dvalue');
    });

    test('should decode URL', async () => {
      const result = await stringTools.urlDecode.run({ text: 'hello%20world%20%26%20test%3Dvalue' });
      expect(result.result).toBe('hello world & test=value');
    });

    test('should handle special characters', async () => {
      const text = 'hello@example.com?param=1&another=2';
      const encoded = await stringTools.urlEncode.run({ text });
      const decoded = await stringTools.urlDecode.run({ text: encoded.result });
      expect(decoded.result).toBe(text);
    });
  });

  describe('HTML Encoding/Decoding', () => {
    test('should encode HTML entities', async () => {
      const result = await stringTools.htmlEncode.run({ text: '<div>Hello & "World"</div>' });
      // The 'he' library uses hexadecimal entities by default
      expect(result.result).toMatch(/&#x3C;|&lt;/);
      expect(result.result).toMatch(/&#x3E;|&gt;/);
      expect(result.result).toMatch(/&#x26;|&amp;/);
      // Verify special characters are encoded
      expect(result.result).not.toContain('<div>');
    });

    test('should decode HTML entities', async () => {
      const result = await stringTools.htmlDecode.run({ text: '&lt;div&gt;Hello &amp; &quot;World&quot;&lt;/div&gt;' });
      expect(result.result).toBe('<div>Hello & "World"</div>');
    });
  });

  describe('Unicode Escape/Unescape', () => {
    test('should escape to unicode', async () => {
      const result = await stringTools.unicodeEscape.run({ text: 'Hello' });
      expect(result.result).toMatch(/^\\u[0-9a-f]{4}/);
    });

    test('should unescape unicode', async () => {
      const result = await stringTools.unicodeUnescape.run({ text: '\\u0048\\u0065\\u006c\\u006c\\u006f' });
      expect(result.result).toBe('Hello');
    });
  });

  describe('ASCII/Unicode Conversion', () => {
    test('should convert ASCII to unicode codes', async () => {
      const result = await stringTools.asciiToUnicode.run({ text: 'ABC' });
      expect(result.result).toBe('65 66 67');
    });

    test('should convert unicode codes to ASCII', async () => {
      const result = await stringTools.unicodeToAscii.run({ text: '65 66 67' });
      expect(result.result).toBe('ABC');
    });
  });
});
