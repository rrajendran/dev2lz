const stringTools = require('../../plugins/string-tools');

describe('Whitespace Tools', () => {
  describe('Trim', () => {
    test('should trim both sides', async () => {
      const result = await stringTools.trimBoth.run({ text: '  hello world  ' });
      expect(result.result).toBe('hello world');
    });

    test('should trim start', async () => {
      const result = await stringTools.trimStart.run({ text: '  hello world  ' });
      expect(result.result).toBe('hello world  ');
    });

    test('should trim end', async () => {
      const result = await stringTools.trimEnd.run({ text: '  hello world  ' });
      expect(result.result).toBe('  hello world');
    });
  });

  describe('Normalize Spaces', () => {
    test('should collapse multiple spaces', async () => {
      const result = await stringTools.normalizeSpaces.run({ text: 'Hello   World' });
      expect(result.result).toBe('Hello World');
    });
  });

  describe('Tabs ↔ Spaces', () => {
    test('should convert tabs to spaces', async () => {
      const result = await stringTools.tabsToSpaces.run({ text: '\thello', tabWidth: 2 });
      expect(result.result).toBe('  hello');
    });

    test('should convert spaces to tabs', async () => {
      const result = await stringTools.spacesToTabs.run({ text: '    hello', tabWidth: 2 });
      expect(result.result).toContain('\t');
    });
  });

  describe('Newlines to Spaces', () => {
    test('should replace newlines with spaces', async () => {
      const result = await stringTools.newlinesToSpaces.run({ text: 'Line1\nLine2' });
      expect(result.result).toBe('Line1 Line2');
    });
  });

  describe('Normalize Line Endings', () => {
    test('should normalize CRLF to LF', async () => {
      const result = await stringTools.normalizeLineEndings.run({ text: 'Line1\r\nLine2', target: 'LF' });
      expect(result.result).toBe('Line1\nLine2');
    });

    test('should normalize LF to CRLF', async () => {
      const result = await stringTools.normalizeLineEndings.run({ text: 'Line1\nLine2', mode: 'CRLF' });
      expect(result.result).toBe('Line1\r\nLine2');
    });
  });
});