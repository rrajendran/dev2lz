const stringTools = require('../../plugins/string-tools');

describe('Search and Replace Tools', () => {
  describe('Find & replace', () => {
    test('should replace occurrences', async () => {
      const result = await stringTools.findReplace.run({ text: 'Hello World', find: 'World', replace: 'There' });
      expect(result.result).toBe('Hello There');
    });

    test('should handle missing find term', async () => {
      const result = await stringTools.findReplace.run({ text: 'Hello World', find: '', replace: 'X' });
      expect(result.result).toBe('Hello World');
    });
  });

  describe('Regex replace', () => {
    test('should replace pattern matches', async () => {
      const result = await stringTools.regexReplace.run({ text: 'abc123def', pattern: '\\d+', replace: 'NUM' });
      expect(result.result).toBe('abcNUMdef');
    });

    test('should honor flags', async () => {
      const result = await stringTools.regexReplace.run({ text: 'AaA', pattern: 'a', replace: 'x', flags: 'gi' });
      expect(result.result).toBe('xxx');
    });
  });

  describe('Regex extract', () => {
    test('should extract matches', async () => {
      const result = await stringTools.regexExtract.run({ text: 'email@example.com', pattern: '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+', flags: 'g' });
      expect(result.matches).toContain('email@example.com');
    });

    test('should return empty when no match', async () => {
      const result = await stringTools.regexExtract.run({ text: 'no email here', pattern: '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+', flags: 'g' });
      expect(result.matches).toEqual([]);
    });
  });

  describe('Highlight matches', () => {
    test('should wrap matches', async () => {
      const result = await stringTools.highlightMatches.run({ text: 'Hello World', pattern: 'World', flags: 'g' });
      expect(result.result).toContain('<mark>World</mark>');
    });
  });
});