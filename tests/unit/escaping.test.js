const stringTools = require('../../plugins/string-tools');

describe('Escaping Tools', () => {
  describe('JSON string escape/unescape', () => {
    test('should escape quotes and backslash', async () => {
      const result = await stringTools.jsonEscape.run({ text: 'Say "Hello" \\ path' });
      expect(result.result).toContain('\\"');
      expect(result.result).toContain('\\\\');
    });

    test('should unescape quotes and backslash', async () => {
      const result = await stringTools.jsonUnescape.run({ text: 'Say \\"Hello\\" \\\\ path' });
      expect(result.result).toContain('Say');
      expect(result.result).toContain('Hello');
      expect(result.result).toContain('path');
    });

    test('should handle newlines and tabs', async () => {
      const result = await stringTools.jsonEscape.run({ text: 'Line1\nLine2\tTab' });
      expect(result.result).toContain('\\n');
      expect(result.result).toContain('\\t');
    });
  });

  describe('SQL string escape', () => {
    test('should escape single quotes', async () => {
      const result = await stringTools.sqlEscape.run({ text: "O'Reilly" });
      expect(result.result).toContain("''");
    });

    test('should escape backslashes', async () => {
      const result = await stringTools.sqlEscape.run({ text: 'Path\\File' });
      expect(result.result).toContain('\\\\');
    });
  });

  describe('Shell escape/unescape', () => {
    test('should escape spaces', async () => {
      const result = await stringTools.shellEscape.run({ text: 'file name with spaces.txt' });
      expect(result.result).toBe("'file name with spaces.txt'");
    });

    test('should unescape shell escaped string', async () => {
      const escaped = await stringTools.shellEscape.run({ text: 'hello world' });
      const unescaped = await stringTools.shellUnescape.run({ text: escaped.result });
      expect(unescaped.result).toContain('hello');
      expect(unescaped.result).toContain('world');
    });
  });

  describe('Regex escape/unescape', () => {
    test('should escape regex special chars', async () => {
      const result = await stringTools.regexEscape.run({ text: 'test.txt' });
      expect(result.result).toContain('\\.');
    });

    test('should unescape regex escapes', async () => {
      const result = await stringTools.regexUnescape.run({ text: '\\(\\d\\+\\)' });
      expect(result.result).toContain('(');
      expect(result.result).toContain(')');
      expect(result.result).toContain('+');
    });
  });
});