const converters = require('../../plugins/converters');

describe('Structure Conversion Tools', () => {
  describe('JSON to YAML', () => {
    test('should convert JSON to YAML', async () => {
      const result = await converters.jsonToYaml.run({
        json: '{"name": "test", "value": 123}',
      });
      expect(result.yaml).toContain('name: test');
      expect(result.yaml).toContain('value: 123');
    });

    test('should handle nested objects', async () => {
      const json = '{"user": {"name": "John", "age": 30}}';
      const result = await converters.jsonToYaml.run({ json });
      expect(result.yaml).toContain('user:');
      expect(result.yaml).toContain('name: John');
      expect(result.yaml).toContain('age: 30');
    });

    test('should handle arrays', async () => {
      const json = '{"items": [1, 2, 3]}';
      const result = await converters.jsonToYaml.run({ json });
      expect(result.yaml).toContain('items:');
    });
  });

  describe('YAML to JSON', () => {
    test('should convert YAML to JSON', async () => {
      const result = await converters.yamlToJson.run({
        yaml: 'name: test\nvalue: 123',
      });
      const parsed = JSON.parse(result.json);
      expect(parsed.name).toBe('test');
      expect(parsed.value).toBe(123);
    });

    test('should handle nested structures', async () => {
      const yaml = 'user:\n  name: John\n  age: 30';
      const result = await converters.yamlToJson.run({ yaml });
      const parsed = JSON.parse(result.json);
      expect(parsed.user.name).toBe('John');
      expect(parsed.user.age).toBe(30);
    });

    test('should handle arrays in YAML', async () => {
      const yaml = 'items:\n  - item1\n  - item2\n  - item3';
      const result = await converters.yamlToJson.run({ yaml });
      const parsed = JSON.parse(result.json);
      expect(parsed.items).toHaveLength(3);
      expect(parsed.items[0]).toBe('item1');
    });
  });

  describe('JSON/YAML Roundtrip', () => {
    test('should maintain data integrity through roundtrip conversion', async () => {
      const originalData = { name: 'test', value: 123, nested: { key: 'value' } };
      const json = JSON.stringify(originalData);
      
      // JSON -> YAML
      const yamlResult = await converters.jsonToYaml.run({ json });
      
      // YAML -> JSON
      const jsonResult = await converters.yamlToJson.run({ yaml: yamlResult.yaml });
      const parsed = JSON.parse(jsonResult.json);
      
      expect(parsed).toEqual(originalData);
    });
  });

  describe('JSON to XML', () => {
    test('should convert JSON to XML', async () => {
      const result = await converters.jsonToXml.run({
        json: '{"name": "test", "value": 123}',
      });
      expect(result.xml).toContain('<name>test</name>');
      expect(result.xml).toContain('<value>123</value>');
    });

    test('should handle nested objects', async () => {
      const json = '{"user": {"name": "John"}}';
      const result = await converters.jsonToXml.run({ json });
      expect(result.xml).toContain('<user>');
      expect(result.xml).toContain('<name>John</name>');
      expect(result.xml).toContain('</user>');
    });
  });

  describe('XML to JSON', () => {
    test('should convert XML to JSON', async () => {
      const xml = '<root><name>test</name><value>123</value></root>';
      const result = await converters.xmlToJson.run({ xml });
      const parsed = JSON.parse(result.json);
      expect(parsed.root.name).toBeDefined();
      expect(parsed.root.value).toBeDefined();
    });

    test('should handle nested XML elements', async () => {
      const xml = '<root><user><name>John</name></user></root>';
      const result = await converters.xmlToJson.run({ xml });
      const parsed = JSON.parse(result.json);
      expect(parsed.root.user.name).toBeDefined();
    });
  });
});
