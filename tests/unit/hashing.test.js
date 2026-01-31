const stringTools = require('../../plugins/string-tools');

describe('Hashing Tools', () => {
  describe('MD5', () => {
    test('should generate valid MD5 hash', async () => {
      const result = await stringTools.md5.run({ text: 'Hello World' });
      expect(result.result).toMatch(/^[a-f0-9]{32}$/);
    });

    test('should generate consistent hash', async () => {
      const r1 = await stringTools.md5.run({ text: 'test' });
      const r2 = await stringTools.md5.run({ text: 'test' });
      expect(r1.result).toBe(r2.result);
    });

    test('should handle empty input', async () => {
      const result = await stringTools.md5.run({ text: '' });
      expect(result.result).toMatch(/^[a-f0-9]{32}$/);
    });
  });

  describe('SHA-1', () => {
    test('should generate valid SHA-1 hash', async () => {
      const result = await stringTools.sha1.run({ text: 'Hello World' });
      expect(result.result).toMatch(/^[a-f0-9]{40}$/);
    });
  });

  describe('SHA-256', () => {
    test('should generate valid SHA-256 hash', async () => {
      const result = await stringTools.sha256.run({ text: 'Test@123!#$' });
      expect(result.result).toMatch(/^[a-f0-9]{64}$/);
    });
  });

  describe('SHA-512', () => {
    test('should generate valid SHA-512 hash', async () => {
      const result = await stringTools.sha512.run({ text: 'Hello World' });
      expect(result.result).toMatch(/^[a-f0-9]{128}$/);
    });

    test('should generate consistent hash', async () => {
      const r1 = await stringTools.sha512.run({ text: 'test' });
      const r2 = await stringTools.sha512.run({ text: 'test' });
      expect(r1.result).toBe(r2.result);
    });
  });

  describe('HMAC', () => {
    test('should generate HMAC-SHA256 hash', async () => {
      const result = await stringTools.hmac.run({ text: 'Hello World', key: 'secret', algorithm: 'sha256' });
      expect(result.result).toMatch(/^[a-f0-9]{64}$/);
    });

    test('should generate different hashes for different keys', async () => {
      const r1 = await stringTools.hmac.run({ text: 'Hello World', key: 'key1', algorithm: 'sha256' });
      const r2 = await stringTools.hmac.run({ text: 'Hello World', key: 'key2', algorithm: 'sha256' });
      expect(r1.result).not.toBe(r2.result);
    });
  });
});