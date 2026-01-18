const generators = require("../../plugins/generators");

describe("Generator Plugins", () => {
  describe("UUID Generator", () => {
    test("should generate single UUID", async () => {
      const result = await generators.uuidGenerator.run({ count: 1 });
      expect(result.uuids).toHaveLength(1);
      expect(result.uuids[0]).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
      );
    });

    test("should generate multiple UUIDs", async () => {
      const result = await generators.uuidGenerator.run({ count: 5 });
      expect(result.uuids).toHaveLength(5);
    });
  });

  describe("Password Generator", () => {
    test("should generate password with default length", async () => {
      const result = await generators.passwordGenerator.run({
        length: 16,
      });
      expect(result.password).toHaveLength(16);
    });

    test("should generate password with custom length", async () => {
      const result = await generators.passwordGenerator.run({
        length: 32,
      });
      expect(result.password).toHaveLength(32);
    });

    test("should include symbols when requested", async () => {
      const result = await generators.passwordGenerator.run({
        length: 20,
        includeSymbols: true,
      });
      expect(result.password).toMatch(/[!@#$%^&*()_+\-=\[\]{}|;:,.<>?]/);
    });
  });

  describe("Hash Generator", () => {
    test("should generate SHA256 hash", async () => {
      const result = await generators.hashGenerator.run({
        text: "Hello World",
        algorithm: "sha256",
      });
      expect(result.hash).toBe(
        "a591a6d40bf420404a011733cfb7b190d62c65bf0bcda32b57b277d9ad9f146e"
      );
    });

    test("should generate MD5 hash", async () => {
      const result = await generators.hashGenerator.run({
        text: "Hello World",
        algorithm: "md5",
      });
      expect(result.hash).toBe("b10a8db164e0754105b7a99be72e3fe5");
    });
  });

  describe("Lorem Ipsum Generator", () => {
    test("should generate lorem ipsum text", async () => {
      const result = await generators.loremIpsumGenerator.run({
        paragraphs: 2,
        wordsPerParagraph: 10,
      });

      // Validate paragraphs count
      const paragraphs = result.text.split('\n\n');
      expect(paragraphs).toHaveLength(2);

      // Allowed vocabulary used by the generator
      const vocab = [
        'lorem',
        'ipsum',
        'dolor',
        'sit',
        'amet',
        'consectetur',
        'adipiscing',
        'elit',
        'sed',
        'do',
        'eiusmod',
        'tempor',
        'incididunt',
        'ut',
        'labore',
        'et',
        'dolore',
        'magna',
        'aliqua',
      ];

      // Each paragraph should have the requested number of words and use only vocab words
      paragraphs.forEach((p) => {
        const words = p
          .replace(/[\.\,]$/g, '')
          .split(/\s+/)
          .map((w) => w.replace(/[^a-zA-Z]/g, '').toLowerCase())
          .filter(Boolean);
        expect(words).toHaveLength(10);
        words.forEach((w) => expect(vocab).toContain(w));
      });
    });
  });
});
