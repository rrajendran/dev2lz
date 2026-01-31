const stringTools = require('../../plugins/string-tools');

describe('Encoding/Decoding Extra Cases', () => {
  describe('HTML Encode/Decode', () => {
    test('should encode HTML entities with tags and quotes', async () => {
      const result = await stringTools.htmlEncode.run({ text: '<div>Hello & "World"</div>' });
      expect(result.result).toMatch(/&lt;div&gt;|&#x3C;div&#x3E;/);
      expect(result.result).toMatch(/&amp;|&#x26;/);
      expect(result.result).toMatch(/&quot;|&#x22;/);
    });

    test('should decode HTML entities', async () => {
      const result = await stringTools.htmlDecode.run({ text: '&lt;div&gt;Hello &amp; &quot;World&quot;&lt;/div&gt;' });
      expect(result.result).toBe('<div>Hello & "World"</div>');
    });
  });

  describe('Unicode Escape/Unescape', () => {
    test('should escape unicode including emoji', async () => {
      const result = await stringTools.unicodeEscape.run({ text: 'Hello 🌍' });
      expect(result.result).toMatch(/\\u[0-9a-f]{4}/i);
    });

    test('should unescape unicode sequences', async () => {
      const result = await stringTools.unicodeUnescape.run({ text: '\\u0048\\u0065\\u006c\\u006c\\u006f' });
      expect(result.result).toBe('Hello');
    });
  });
});