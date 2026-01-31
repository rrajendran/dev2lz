const { test } = require('./fixtures');
const { expect } = require('@playwright/test');

test.describe('Structure Conversion Tools E2E', () => {

  test('JSON to YAML basic object', async ({ runTool }) => {
    const result = await runTool('JSON to YAML', '{"name":"John","age":30}');
    expect(result).toContain('name:');
    expect(result).toContain('age:');
    expect(result).toContain('John');
    expect(result).toContain('30');
  });

  test('YAML to JSON basic object', async ({ runTool }) => {
    const result = await runTool('YAML to JSON', 'name: John\nage: 30');
    expect(result).toContain('"name"');
    expect(result).toContain('"John"');
    expect(result).toContain('"age"');
    expect(result).toContain('30');
  });

  test('JSON to YAML nested structure', async ({ runTool }) => {
    const result = await runTool('JSON to YAML', '{"user":{"name":"John","address":{"city":"NYC"}}}');
    expect(result).toContain('user:');
    expect(result).toContain('name:');
    expect(result).toContain('address:');
    expect(result).toContain('city:');
  });

  test('YAML to JSON nested structure', async ({ runTool }) => {
    const input = 'user:\n  name: John\n  address:\n    city: NYC';
    const result = await runTool('YAML to JSON', input);
    expect(result).toContain('"user"');
    expect(result).toContain('"name"');
    expect(result).toContain('"address"');
    expect(result).toContain('"city"');
  });

  test('JSON to YAML array', async ({ runTool }) => {
    const result = await runTool('JSON to YAML', '{"items":["apple","banana","cherry"]}');
    expect(result).toContain('items:');
    expect(result).toContain('apple');
    expect(result).toContain('banana');
    expect(result).toContain('cherry');
  });

  test('YAML to JSON array', async ({ runTool }) => {
    const input = 'items:\n  - apple\n  - banana\n  - cherry';
    const result = await runTool('YAML to JSON', input);
    expect(result).toContain('"items"');
    expect(result).toContain('"apple"');
    expect(result).toContain('"banana"');
  });

  test('JSON to XML basic object', async ({ runTool }) => {
    const result = await runTool('JSON to XML', '{"name":"John","age":30}');
    expect(result).toContain('<name>John</name>');
    expect(result).toContain('<age>30</age>');
  });

  test('XML to JSON basic structure', async ({ runTool }) => {
    const result = await runTool('XML to JSON', '<root><name>John</name><age>30</age></root>');
    expect(result).toContain('"name"');
    expect(result).toContain('"John"');
    expect(result).toContain('"age"');
  });

  test('JSON to XML nested object', async ({ runTool }) => {
    const result = await runTool('JSON to XML', '{"user":{"name":"John","age":30}}');
    expect(result).toContain('<user>');
    expect(result).toContain('<name>John</name>');
    expect(result).toContain('</user>');
  });

  test('XML to JSON nested elements', async ({ runTool }) => {
    const result = await runTool('XML to JSON', '<root><user><name>John</name></user></root>');
    expect(result).toContain('"user"');
    expect(result).toContain('"name"');
    expect(result).toContain('"John"');
  });

  test('JSON to XML with array', async ({ runTool }) => {
    const result = await runTool('JSON to XML', '{"items":["a","b","c"]}');
    expect(result).toContain('<items>');
    expect(result).toContain('a');
    expect(result).toContain('b');
  });

  test('Roundtrip JSON to YAML to JSON', async ({ runTool }) => {
    const yaml = await runTool('JSON to YAML', '{"name":"Test","value":123}');
    const json = await runTool('YAML to JSON', yaml);
    expect(json).toContain('"name"');
    expect(json).toContain('"Test"');
    expect(json).toContain('123');
  });

  test('JSON to YAML handles boolean', async ({ runTool }) => {
    const result = await runTool('JSON to YAML', '{"active":true,"disabled":false}');
    expect(result).toContain('active:');
    expect(result).toContain('true');
    expect(result).toContain('false');
  });

  test('YAML to JSON handles null', async ({ runTool }) => {
    const result = await runTool('YAML to JSON', 'value: null');
    expect(result).toContain('null');
  });

  test('JSON to XML handles numbers', async ({ runTool }) => {
    const result = await runTool('JSON to XML', '{"count":42,"price":19.99}');
    expect(result).toContain('42');
    expect(result).toContain('19.99');
  });

  test('YAML to JSON empty object', async ({ runTool }) => {
    const result = await runTool('YAML to JSON', '{}');
    expect(result).toContain('{}');
  });

  test('JSON to YAML pretty formatting', async ({ runTool }) => {
    const result = await runTool('JSON to YAML', '{"a":1,"b":2}');
    expect(result).toMatch(/\n/);
    expect(result).toContain('a:');
    expect(result).toContain('b:');
  });
});
