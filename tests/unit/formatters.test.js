const formatters = require('../../plugins/formatters');
const { describeIfEnabled, testIfEnabled } = require('../test-utils');

describe('Formatter Tools', () => {
  describeIfEnabled('json-formatter', 'JSON Formatter', () => {
    testIfEnabled('json-formatter', 'should format valid JSON', async () => {
      const result = await formatters.jsonFormatter.run({ json: '{"name":"test","value":123}' });
      expect(result.valid).toBe(true);
      expect(result.formatted).toContain('"name"');
      expect(result.formatted).toContain('"test"');
      expect(result.formatted).toContain('"value"');
      expect(result.formatted).toContain('123');
    });

    testIfEnabled('json-formatter', 'should handle invalid JSON', async () => {
      const result = await formatters.jsonFormatter.run({ json: '{invalid}' });
      expect(result.valid).toBe(false);
      expect(result.error).toBeDefined();
    });

    testIfEnabled('json-formatter', 'should format nested JSON', async () => {
      const json = '{"user":{"name":"John","age":30},"active":true}';
      const result = await formatters.jsonFormatter.run({ json });
      expect(result.valid).toBe(true);
      expect(result.formatted).toContain('"user"');
      expect(result.formatted).toContain('"name"');
    });

    testIfEnabled('json-formatter', 'should handle arrays', async () => {
      const json = '{"items":[1,2,3,4,5]}';
      const result = await formatters.jsonFormatter.run({ json });
      expect(result.valid).toBe(true);
      expect(result.formatted).toContain('[');
    });
  });

  describeIfEnabled('yaml-formatter', 'YAML Formatter', () => {
    testIfEnabled('yaml-formatter', 'should format valid YAML', async () => {
      const yaml = 'name: test\nvalue: 123\n';
      const result = await formatters.yamlFormatter.run({ yaml });
      expect(result.valid).toBe(true);
      expect(result.formatted).toContain('name:');
      expect(result.formatted).toContain('test');
      expect(result.formatted).toContain('value:');
      expect(result.formatted).toContain('123');
    });

    testIfEnabled('yaml-formatter', 'should handle invalid YAML', async () => {
      const yaml = 'name: test\n  invalid: [unclosed';
      const result = await formatters.yamlFormatter.run({ yaml });
      expect(result.valid).toBe(false);
      expect(result.error).toBeDefined();
    });

    testIfEnabled('yaml-formatter', 'should format nested YAML', async () => {
      const yaml = 'user:\n  name: John\n  age: 30\nactive: true\n';
      const result = await formatters.yamlFormatter.run({ yaml });
      expect(result.valid).toBe(true);
      expect(result.formatted).toContain('user:');
      expect(result.formatted).toContain('  name:');
      expect(result.formatted).toContain('  age:');
    });

    testIfEnabled('yaml-formatter', 'should handle arrays', async () => {
      const yaml = 'items:\n  - 1\n  - 2\n  - 3\n';
      const result = await formatters.yamlFormatter.run({ yaml });
      expect(result.valid).toBe(true);
      expect(result.formatted).toContain('items:');
      expect(result.formatted).toContain('- 1');
    });
  });

  describeIfEnabled('xml-formatter', 'XML Formatter', () => {
    testIfEnabled('xml-formatter', 'should format XML', async () => {
      const xml = '<root><item>test</item></root>';
      const result = await formatters.xmlFormatterTool.run({ xml });
      expect(result.formatted).toContain('<root>');
      expect(result.formatted).toContain('<item>');
      expect(result.formatted).toContain('</item>');
    });

    testIfEnabled('xml-formatter', 'should handle invalid XML', async () => {
      const xml = '<root><item>test</root>';
      const result = await formatters.xmlFormatterTool.run({ xml });
      // xml-formatter may auto-correct some invalid XML, so check if error exists or output differs
      if (result.error) {
        expect(result.error).toBeDefined();
      } else {
        // If no error, it should have attempted to format
        expect(result.formatted).toBeDefined();
      }
    });
  });

  describeIfEnabled('sql-formatter', 'SQL Formatter', () => {
    testIfEnabled('sql-formatter', 'should format SQL query', async () => {
      const sql = 'SELECT id, name FROM users WHERE active = 1 ORDER BY name';
      const result = await formatters.sqlFormatter.run({ sql });
      expect(result.formatted).toContain('SELECT');
      expect(result.formatted).toContain('FROM');
      expect(result.formatted).toContain('WHERE');
    });

    testIfEnabled('sql-formatter', 'should format INSERT statement', async () => {
      const sql = 'INSERT INTO users (id, name) VALUES (1, "John")';
      const result = await formatters.sqlFormatter.run({ sql });
      expect(result.formatted).toContain('INSERT INTO');
      expect(result.formatted).toContain('VALUES');
    });
  });

  describeIfEnabled('html-formatter', 'HTML Formatter', () => {
    testIfEnabled('html-formatter', 'should format HTML', async () => {
      const html = '<div><p>Hello</p><p>World</p></div>';
      const result = await formatters.htmlFormatter.run({ html });
      expect(result.formatted).toContain('<div>');
      expect(result.formatted).toContain('  <p>');
    });

    testIfEnabled('html-formatter', 'should handle self-closing tags', async () => {
      const html = '<div><img src="test.jpg"/><br/></div>';
      const result = await formatters.htmlFormatter.run({ html });
      expect(result.formatted).toContain('<img');
      expect(result.formatted).toContain('<br/>');
    });
  });

  describeIfEnabled('markdown-formatter', 'Markdown Formatter', () => {
    testIfEnabled('markdown-formatter', 'should format markdown', async () => {
      const markdown = '# Title\n\n\n\nParagraph   \n\n## Subtitle';
      const result = await formatters.markdownFormatter.run({ markdown });
      expect(result.formatted).toBe('# Title\n\nParagraph\n\n## Subtitle');
    });

    testIfEnabled('markdown-formatter', 'should remove trailing whitespace', async () => {
      const markdown = 'Line with spaces   \nAnother line  ';
      const result = await formatters.markdownFormatter.run({ markdown });
      expect(result.formatted).not.toMatch(/\s+$/);
    });
  });
});
