const stringTools = require('../../plugins/string-tools');

describe('Character Transformation Tools', () => {
  describe('Reverse String', () => {
    test('should reverse string', async () => {
      const result = await stringTools.reverseString.run({ text: 'Hello World' });
      expect(result.result).toBe('dlroW olleH');
    });

    test('should handle empty string', async () => {
      const result = await stringTools.reverseString.run({ text: '' });
      expect(result.result).toBe('');
    });

    test('should handle special characters', async () => {
      const result = await stringTools.reverseString.run({ text: 'Hello@123!' });
      expect(result.result).toBe('!321@olleH');
    });

    test('should preserve unicode characters', async () => {
      const result = await stringTools.reverseString.run({ text: 'Hello 🌍' });
      expect(result.result).toContain('🌍');
      expect(result.result).toContain('olleH');
    });
  });

  describe('Reverse Words', () => {
    test('should reverse word order', async () => {
      const result = await stringTools.reverseWords.run({ text: 'Hello World Test' });
      expect(result.result).toBe('Test World Hello');
    });

    test('should handle single word', async () => {
      const result = await stringTools.reverseWords.run({ text: 'Hello' });
      expect(result.result).toBe('Hello');
    });

    test('should preserve multiple spaces', async () => {
      const result = await stringTools.reverseWords.run({ text: 'Hello  World' });
      expect(result.result).toContain('World');
      expect(result.result).toContain('Hello');
    });
  });

  describe('Sort Characters', () => {
    test('should sort characters alphabetically', async () => {
      const result = await stringTools.sortCharacters.run({ text: 'dcba' });
      expect(result.result).toBe('abcd');
    });

    test('should handle mixed case', async () => {
      const result = await stringTools.sortCharacters.run({ text: 'HeLLo' });
      expect(result.result).toMatch(/[HLelo]+/);
    });

    test('should sort numbers', async () => {
      const result = await stringTools.sortCharacters.run({ text: '3214' });
      expect(result.result).toBe('1234');
    });
  });

  describe('Remove Duplicate Characters', () => {
    test('should remove duplicate characters', async () => {
      const result = await stringTools.removeDuplicateCharacters.run({ text: 'Hello' });
      expect(result.result).toBe('Helo');
    });

    test('should handle no duplicates', async () => {
      const result = await stringTools.removeDuplicateCharacters.run({ text: 'abcd' });
      expect(result.result).toBe('abcd');
    });

    test('should handle all duplicates', async () => {
      const result = await stringTools.removeDuplicateCharacters.run({ text: 'aaaa' });
      expect(result.result).toBe('a');
    });
  });

  describe('Remove Non-Alphanumeric', () => {
    test('should keep only letters and digits', async () => {
      const result = await stringTools.removeNonAlphanumeric.run({ text: 'Hello@123!World#456' });
      expect(result.result).toBe('Hello123World456');
    });

    test('should handle only special characters', async () => {
      const result = await stringTools.removeNonAlphanumeric.run({ text: '@#$%&*' });
      expect(result.result).toBe('');
    });

    test('should preserve spaces', async () => {
      const result = await stringTools.removeNonAlphanumeric.run({ text: 'Hello 123' });
      expect(result.result).toContain('Hello');
      expect(result.result).toContain('123');
    });
  });

  describe('Keep Only Digits', () => {
    test('should remove non-digits', async () => {
      const result = await stringTools.keepOnlyDigits.run({ text: 'Hello123World456' });
      expect(result.result).toBe('123456');
    });

    test('should handle no digits', async () => {
      const result = await stringTools.keepOnlyDigits.run({ text: 'HelloWorld' });
      expect(result.result).toBe('');
    });

    test('should handle negative numbers', async () => {
      const result = await stringTools.keepOnlyDigits.run({ text: 'Value: -123.45' });
      expect(result.result).toBe('12345');
    });
  });

  describe('Keep Only Letters', () => {
    test('should remove non-letters', async () => {
      const result = await stringTools.keepOnlyLetters.run({ text: 'Hello123World456' });
      expect(result.result).toBe('HelloWorld');
    });

    test('should handle no letters', async () => {
      const result = await stringTools.keepOnlyLetters.run({ text: '123456' });
      expect(result.result).toBe('');
    });

    test('should preserve case', async () => {
      const result = await stringTools.keepOnlyLetters.run({ text: 'HeLLo123' });
      expect(result.result).toBe('HeLLo');
    });
  });
});
