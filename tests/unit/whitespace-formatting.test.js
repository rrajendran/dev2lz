const stringTools = require('../../plugins/string-tools');

describe('Whitespace and Formatting Tools', () => {
  describe('Trim Operations', () => {
    test('should trim both sides', async () => {
      const result = await stringTools.trimBoth.run({ text: '  hello world  ' });
      expect(result.result).toBe('hello world');
    });

    test('should trim start only', async () => {
      const result = await stringTools.trimStart.run({ text: '  hello world  ' });
      expect(result.result).toBe('hello world  ');
    });

    test('should trim end only', async () => {
      const result = await stringTools.trimEnd.run({ text: '  hello world  ' });
      expect(result.result).toBe('  hello world');
    });

    test('should handle strings with no whitespace', async () => {
      const result = await stringTools.trimBoth.run({ text: 'hello' });
      expect(result.result).toBe('hello');
    });
  });

  describe('Space Normalization', () => {
    test('should normalize multiple spaces to single space', async () => {
      const result = await stringTools.normalizeSpaces.run({ text: 'hello    world   test' });
      expect(result.result).toBe('hello world test');
    });

    test('should handle tabs and newlines', async () => {
      const result = await stringTools.normalizeSpaces.run({ text: 'hello\t\tworld\n\ntest' });
      expect(result.result).toBe('hello world test');
    });

    test('should remove all spaces', async () => {
      const result = await stringTools.removeAllSpaces.run({ text: 'hello world test' });
      expect(result.result).toBe('helloworldtest');
    });
  });

  describe('Tab and Space Conversion', () => {
    test('should convert tabs to spaces (default 2 spaces)', async () => {
      const result = await stringTools.tabsToSpaces.run({ text: 'hello\tworld\ttest' });
      expect(result.result).toBe('hello  world  test');
    });

    test('should convert tabs to spaces (4 spaces)', async () => {
      const result = await stringTools.tabsToSpaces.run({ text: 'hello\tworld', tabWidth: 4 });
      expect(result.result).toBe('hello    world');
    });

    test('should convert spaces to tabs (default 2 spaces)', async () => {
      const result = await stringTools.spacesToTabs.run({ text: 'hello  world  test' });
      expect(result.result).toBe('hello\tworld\ttest');
    });

    test('should convert spaces to tabs (4 spaces)', async () => {
      const result = await stringTools.spacesToTabs.run({ text: 'hello    world', tabWidth: 4 });
      expect(result.result).toBe('hello\tworld');
    });
  });

  describe('Line Ending Normalization', () => {
    test('should normalize to LF', async () => {
      const result = await stringTools.normalizeLineEndings.run({ 
        text: 'line1\r\nline2\nline3',
        mode: 'LF'
      });
      // normalizeLineEndings replaces \r\n with \n in LF mode
      expect(result.result).toBe('line1\nline2\nline3');
      expect(result.result).not.toContain('\r');
    });

    test('should normalize to CRLF', async () => {
      const result = await stringTools.normalizeLineEndings.run({ 
        text: 'line1\nline2\nline3',
        mode: 'CRLF'
      });
      expect(result.result).toBe('line1\r\nline2\r\nline3');
    });

    test('should convert newlines to spaces', async () => {
      const result = await stringTools.newlinesToSpaces.run({ text: 'line1\nline2\nline3' });
      expect(result.result).toBe('line1 line2 line3');
    });
  });
});
