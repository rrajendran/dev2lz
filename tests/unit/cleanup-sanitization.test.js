const stringTools = require('../../plugins/string-tools');

describe('Cleanup and Sanitization Tools', () => {
  describe('Remove Punctuation', () => {
    test('should remove punctuation', async () => {
      const result = await stringTools.removePunctuation.run({ text: 'Hello, World! How are you?' });
      expect(result.result).toBe('Hello World How are you');
    });

    test('should handle multiple punctuation types', async () => {
      const result = await stringTools.removePunctuation.run({ text: 'Test: @#$%^&*()' });
      expect(result.result).toContain('Test');
      expect(result.result).not.toMatch(/[!@#$%^&*(),.?;:]/);
    });

    test('should handle empty input', async () => {
      const result = await stringTools.removePunctuation.run({ text: '' });
      expect(result.result).toBe('');
    });
  });

  describe('Remove Emojis', () => {
    test('should remove emojis from text', async () => {
      const result = await stringTools.removeEmojis.run({ text: 'Hello 😊🌍' });
      expect(result.result).toBe('Hello ');
    });

    test('should handle text without emojis', async () => {
      const result = await stringTools.removeEmojis.run({ text: 'Hello World' });
      expect(result.result).toBe('Hello World');
    });
  });

  describe('Remove Diacritics', () => {
    test('should remove accents', async () => {
      const result = await stringTools.removeDiacritics.run({ text: 'café résumé' });
      expect(result.result).toBe('cafe resume');
    });

    test('should handle empty input', async () => {
      const result = await stringTools.removeDiacritics.run({ text: '' });
      expect(result.result).toBe('');
    });
  });

  describe('Slugify', () => {
    test('should create URL-safe slug', async () => {
      const result = await stringTools.slugify.run({ text: 'Hello World Test' });
      expect(result.result).toBe('hello-world-test');
    });

    test('should remove special characters', async () => {
      const result = await stringTools.slugify.run({ text: 'Hello@World#Test!' });
      expect(result.result).toMatch(/hello.*world.*test/);
      expect(result.result).not.toMatch(/[@#!]/);
    });

    test('should handle accented characters', async () => {
      const result = await stringTools.slugify.run({ text: 'café résumé' });
      expect(result.result).toMatch(/cafe.*resume/);
    });
  });
});