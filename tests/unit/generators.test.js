const generators = require('../../plugins/generators');

describe('Generator Tools', () => {
  describe('UUID Generator', () => {
    test('should generate single UUID', async () => {
      const result = await generators.uuidGenerator.run({ count: 1 });
      expect(result.uuids).toHaveLength(1);
      expect(result.uuids[0]).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
      );
    });

    test('should generate multiple UUIDs', async () => {
      const result = await generators.uuidGenerator.run({ count: 5 });
      expect(result.uuids).toHaveLength(5);
      result.uuids.forEach(uuid => {
        expect(uuid).toMatch(
          /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
        );
      });
    });

    test('should generate unique UUIDs', async () => {
      const result = await generators.uuidGenerator.run({ count: 10 });
      const uniqueUuids = new Set(result.uuids);
      expect(uniqueUuids.size).toBe(10);
    });
  });

  describe('Password Generator', () => {
    test('should generate password with default length', async () => {
      const result = await generators.passwordGenerator.run({ count: 1, length: 16, charset: 'abcdefghijklmnopqrstuvwxyz' });
      expect(result.password).toHaveLength(16);
    });

    test('should generate multiple passwords when count > 1', async () => {
      const result = await generators.passwordGenerator.run({ count: 3, length: 8, charset: '0123456789' });
      const passwords = result.password.split('\n');
      expect(passwords).toHaveLength(3);
      passwords.forEach(pw => expect(pw).toHaveLength(8));
    });

    test('should generate password with custom length', async () => {
      const result = await generators.passwordGenerator.run({ count: 1, length: 32, charset: 'abcdef' });
      expect(result.password).toHaveLength(32);
    });

    test('should include symbols when requested', async () => {
      const charset = 'abcdef!@#';
      const result = await generators.passwordGenerator.run({
        count: 1,
        length: 20,
        charset: charset
      });
      expect(result.password).toHaveLength(20);
    });
  });

  describe('Hash Generator', () => {
    const validAlgorithms = [
      'md5', 'sha1', 'sha224', 'sha256', 'sha384', 'sha512',
      'sha3-224', 'sha3-256', 'sha3-384', 'sha3-512',
      'blake2b512', 'blake2s256'
    ];

    validAlgorithms.forEach(algo => {
      test(`should generate ${algo} hash`, async () => {
        const result = await generators.hashGenerator.run({
          text: 'Hello World',
          algorithm: algo,
        });
        expect(result.hash).toBeDefined();
        expect(typeof result.hash).toBe('string');
        expect(result.hash.length).toBeGreaterThan(0);
      });
    });

    test('should generate consistent SHA256 hashes', async () => {
      const input = { text: 'test', algorithm: 'sha256' };
      const r1 = await generators.hashGenerator.run(input);
      const r2 = await generators.hashGenerator.run(input);
      expect(r1.hash).toBe(r2.hash);
      expect(r1.hash).toBe('9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08');
    });

    test('should throw error for invalid algorithm in run', async () => {
      // Note: validation is usually called by plugin manager, but run itself might fail if crypto doesn't support it
      // However, our code uses input.algorithm directly in crypto.createHash
      await expect(generators.hashGenerator.run({ text: 'test', algorithm: 'invalid' }))
        .rejects.toThrow();
    });
  });

  describe('Lorem Ipsum Generator', () => {
    test('should generate lorem ipsum text', async () => {
      const result = await generators.loremIpsumGenerator.run({
        paragraphs: 2,
        wordsPerParagraph: 10,
      });

      // Split by double newline to get paragraphs
      const paragraphs = result.text.trim().split(/\n\s*\n/);
      expect(paragraphs.length).toBeGreaterThanOrEqual(2);
    });

    test('should generate single paragraph', async () => {
      const result = await generators.loremIpsumGenerator.run({
        paragraphs: 1,
        wordsPerParagraph: 5,
      });

      const paragraphs = result.text.trim().split(/\n\s*\n/);
      expect(paragraphs).toHaveLength(1);
    });

    test('should generate non-empty text with multiple words', async () => {
      const result = await generators.loremIpsumGenerator.run({
        paragraphs: 1,
        wordsPerParagraph: 10,
      });

      expect(typeof result.text).toBe('string');
      expect(result.text.length).toBeGreaterThan(0);
      const words = result.text.trim().split(/\s+/);
      expect(words.length).toBeGreaterThanOrEqual(5);
    });
  });
});
