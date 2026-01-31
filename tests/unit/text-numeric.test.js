const stringTools = require('../../plugins/string-tools');

describe('Text Numeric Tools', () => {
  describe('String to Integer', () => {
    test('should parse integer', async () => {
      const result = await stringTools.stringToInt.run({ text: '12345' });
      expect(result.result).toBe(12345);
    });

    test('should handle invalid input', async () => {
      const result = await stringTools.stringToInt.run({ text: 'abc' });
      expect(result.result).toBeNaN();
    });
  });

  describe('String to Float', () => {
    test('should parse float', async () => {
      const result = await stringTools.stringToFloat.run({ text: '123.45' });
      expect(result.result).toBeCloseTo(123.45);
    });

    test('should handle invalid float', async () => {
      const result = await stringTools.stringToFloat.run({ text: 'abc' });
      expect(result.result).toBeNaN();
    });
  });

  describe('Extract Numbers', () => {
    test('should extract numbers from text', async () => {
      const result = await stringTools.extractNumbers.run({ text: 'Order 123 has 456 items worth $78.90' });
      expect(result.numbers).toContain(123);
      expect(result.numbers).toContain(456);
      expect(result.numbers).toContain(78.9);
    });

    test('should handle no numbers', async () => {
      const result = await stringTools.extractNumbers.run({ text: 'Hello World' });
      expect(result.numbers).toEqual([]);
    });

    test('should handle negative numbers', async () => {
      const result = await stringTools.extractNumbers.run({ text: 'Temperature is -15 degrees' });
      expect(result.numbers).toContain(-15);
    });
  });

  describe('Number to Words', () => {
    test('should convert number to words', async () => {
      const result = await stringTools.numberToWords.run({ number: 123 });
      expect(result.words.toLowerCase()).toContain('one hundred');
    });
  });

  describe('Words to Number (not implemented)', () => {
    test('should return input when not implemented', async () => {
      const result = await stringTools.wordsToNumber.run({ text: 'one two three' });
      expect(result.result).toBe('one two three');
    });
  });
});