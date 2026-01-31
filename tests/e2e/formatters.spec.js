const { test } = require('./fixtures');
const { expect } = require('@playwright/test');

test.describe('Formatter Tools E2E', () => {

  test('Format JSON minified input', async ({ runTool }) => {
    const result = await runTool('JSON Formatter', '{"name":"John","age":30,"city":"NYC"}');
    console.log(result)
    expect(result).toContain('"name"');
    expect(result).toContain('"John"');
    expect(result).toMatch(/\n/); // Should be pretty-printed
  });

  test('Format JSON nested object', async ({ runTool }) => {
    const result = await runTool('JSON Formatter', '{"user":{"name":"John","address":{"city":"NYC"}}}');
    expect(result).toContain('"user"');
    expect(result).toContain('"address"');
    expect(result).toMatch(/\s{2,}/); // Should have indentation
  });

  test('Format JSON array', async ({ runTool }) => {
    const result = await runTool('JSON Formatter', '{"items":["a","b","c"]}');
    expect(result).toContain('"items"');
    expect(result).toContain('"a"');
    expect(result).toMatch(/\[[\s\S]*\]/); // Array should be formatted
  });

  test.skip('Minify JSON formatted input', async ({ runTool }) => {
    const input = '{\n  "name": "John",\n  "age": 30\n}';
    const result = await runTool('Minify JSON', input);
    expect(result).not.toMatch(/\n\s+/); // Should have no extra whitespace
    expect(result).toContain('"name"');
  });

  test('Format XML minified input', async ({ runTool }) => {
    const result = await runTool('XML Formatter', '<root><name>John</name><age>30</age></root>');
    expect(result).toContain('<root>');
    expect(result).toContain('<name>John</name>');
    expect(result).toMatch(/\n/); // Should be pretty-printed
  });

  test('Format XML nested elements', async ({ runTool }) => {
    const result = await runTool('XML Formatter', '<root><user><name>John</name></user></root>');
    expect(result).toContain('<root>');
    expect(result).toContain('<user>');
    expect(result).toMatch(/\s{2,}/); // Should have indentation
  });

  test('Format XML with attributes', async ({ runTool }) => {
    const result = await runTool('XML Formatter', '<root id="1"><item type="test">value</item></root>');
    expect(result).toContain('id="1"');
    expect(result).toContain('type="test"');
    expect(result).toContain('value');
  });

  test.skip('Minify XML formatted input', async ({ runTool }) => {
    const input = '<root>\n  <name>John</name>\n</root>';
    const result = await runTool('Minify XML', input);
    expect(result).not.toMatch(/\n\s+/);
    expect(result).toContain('<name>John</name>');
  });

  test('Format SQL basic query', async ({ runTool }) => {
    const result = await runTool('SQL Formatter', 'SELECT * FROM users WHERE age > 18');
    expect(result).toContain('SELECT');
    expect(result).toContain('FROM');
    expect(result).toContain('WHERE');
  });

  test('Format SQL with JOIN', async ({ runTool }) => {
    const result = await runTool('SQL Formatter', 'SELECT u.name FROM users u JOIN orders o ON u.id=o.user_id');
    expect(result).toContain('SELECT');
    expect(result).toContain('JOIN');
    expect(result).toContain('ON');
  });

  test('Format HTML basic markup', async ({ runTool }) => {
    const result = await runTool('HTML Formatter', '<div><p>Hello</p></div>');
    expect(result).toContain('<div>');
    expect(result).toContain('<p>Hello</p>');
  });

  test('Format HTML nested elements', async ({ runTool }) => {
    const result = await runTool('HTML Formatter', '<html><body><div><p>Test</p></div></body></html>');
    expect(result).toContain('<html>');
    expect(result).toContain('<body>');
    expect(result).toContain('<div>');
  });

  test.skip('Minify HTML with whitespace', async ({ runTool }) => {
    const input = '<div>\n  <p>Hello</p>\n</div>';
    const result = await runTool('Minify HTML', input);
    expect(result).not.toMatch(/\n\s+/);
    expect(result).toContain('<p>Hello</p>');
  });

  test('Format Markdown adds structure', async ({ runTool }) => {
    const result = await runTool('Markdown Formatter', '# Title\n\nParagraph text\n\n## Section');
    expect(result).toContain('# Title');
    expect(result).toContain('## Section');
  });

  test('Format JSON handles empty object', async ({ runTool }) => {
    const result = await runTool('JSON Formatter', '{}');
    expect(result).toContain('{}');
  });

  test('Format XML handles self-closing tags', async ({ runTool }) => {
    const result = await runTool('XML Formatter', '<root><item/></root>');
    expect(result).toContain('<root>');
    expect(result).toContain('<item');
  });

  test('Format JSON handles numbers', async ({ runTool }) => {
    const result = await runTool('JSON Formatter', '{"count":42,"price":19.99}');
    expect(result).toContain('42');
    expect(result).toContain('19.99');
  });

  test('Format SQL handles multiple statements', async ({ runTool }) => {
    const result = await runTool('SQL Formatter', 'SELECT * FROM users; DELETE FROM logs;');
    expect(result).toContain('SELECT');
    expect(result).toContain('DELETE');
  });
});
