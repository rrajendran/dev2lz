const stringTools = require('../../plugins/string-tools');

describe('Case Conversion Tools', () => {
  describe('Lowercase', () => {
    test('should convert text to lowercase', async () => {
      const result = await stringTools.toLower.run({ text: 'HELLO WORLD' });
      expect(result.result).toBe('hello world');
    });

    test('should handle mixed case', async () => {
      const result = await stringTools.toLower.run({ text: 'HeLLo WoRLd' });
      expect(result.result).toBe('hello world');
    });

    test('should handle empty string', async () => {
      const result = await stringTools.toLower.run({ text: '' });
      expect(result.result).toBe('');
    });
  });

  describe('Uppercase', () => {
    test('should convert text to uppercase', async () => {
      const result = await stringTools.toUpper.run({ text: 'hello world' });
      expect(result.result).toBe('HELLO WORLD');
    });

    test('should handle mixed case', async () => {
      const result = await stringTools.toUpper.run({ text: 'HeLLo WoRLd' });
      expect(result.result).toBe('HELLO WORLD');
    });
  });

  describe('Sentence case', () => {
    test('should convert to sentence case', async () => {
      const result = await stringTools.sentenceCase.run({ text: 'hello world. this is a test.' });
      expect(result.result).toMatch(/^[A-Z]/);
    });
  });

  describe('Title Case', () => {
    test('should convert to title case', async () => {
      const result = await stringTools.titleCase.run({ text: 'hello world from tests' });
      expect(result.result).toBe('Hello World From Tests');
    });
  });

  describe('camelCase', () => {
    test('should convert to camelCase', async () => {
      const result = await stringTools.camelCase.run({ text: 'hello world test' });
      expect(result.result).toBe('helloWorldTest');
    });

    test('should handle hyphenated input', async () => {
      const result = await stringTools.camelCase.run({ text: 'hello-world-test' });
      expect(result.result).toBe('helloWorldTest');
    });

    test('should handle underscored input', async () => {
      const result = await stringTools.camelCase.run({ text: 'hello_world_test' });
      expect(result.result).toBe('helloWorldTest');
    });
  });

  describe('PascalCase', () => {
    test('should convert to PascalCase', async () => {
      const result = await stringTools.pascalCase.run({ text: 'hello world test' });
      expect(result.result).toBe('HelloWorldTest');
    });

    test('should handle hyphenated input', async () => {
      const result = await stringTools.pascalCase.run({ text: 'hello-world-test' });
      expect(result.result).toBe('HelloWorldTest');
    });
  });

  describe('snake_case', () => {
    test('should convert to snake_case', async () => {
      const result = await stringTools.snakeCase.run({ text: 'hello world test' });
      expect(result.result).toBe('hello_world_test');
    });

    test('should handle special characters', async () => {
      const result = await stringTools.snakeCase.run({ text: 'hello@world#test!' });
      expect(result.result).toBe('hello_world_test');
    });
  });

  describe('SCREAMING_SNAKE_CASE', () => {
    test('should convert to SCREAMING_SNAKE_CASE', async () => {
      const result = await stringTools.screamingSnakeCase.run({ text: 'hello world test' });
      expect(result.result).toBe('HELLO_WORLD_TEST');
    });
  });

  describe('kebab-case', () => {
    test('should convert to kebab-case', async () => {
      const result = await stringTools.kebabCase.run({ text: 'hello world test' });
      expect(result.result).toBe('hello-world-test');
    });

    test('should handle special characters', async () => {
      const result = await stringTools.kebabCase.run({ text: 'hello@world#test!' });
      expect(result.result).toBe('hello-world-test');
    });
  });

  describe('Train-Case', () => {
    test('should convert to Train-Case', async () => {
      const result = await stringTools.trainCase.run({ text: 'hello world test' });
      expect(result.result).toBe('Hello-World-Test');
    });
  });

  describe('dot.case', () => {
    test('should convert to dot.case', async () => {
      const result = await stringTools.dotCase.run({ text: 'hello world test' });
      expect(result.result).toBe('hello.world.test');
    });
  });
});
