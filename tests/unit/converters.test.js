const converters = require("../../plugins/converters");

describe("Converter Plugins", () => {
  describe("Base64 Encoder", () => {
    test("should encode text to base64", async () => {
      const result = await converters.base64Encode.run({
        text: "Hello World",
      });
      expect(result.encoded).toBe("SGVsbG8gV29ybGQ=");
    });
  });

  describe("Base64 Decoder", () => {
    test("should decode base64 to text", async () => {
      const result = await converters.base64Decode.run({
        encoded: "SGVsbG8gV29ybGQ=",
      });
      expect(result.text).toBe("Hello World");
    });
  });

  describe("JSON to YAML", () => {
    test("should convert JSON to YAML", async () => {
      const result = await converters.jsonToYaml.run({
        json: '{"name": "test", "value": 123}',
      });
      expect(result.yaml).toContain("name: test");
      expect(result.yaml).toContain("value: 123");
    });
  });

  describe("YAML to JSON", () => {
    test("should convert YAML to JSON", async () => {
      const result = await converters.yamlToJson.run({
        yaml: "name: test\nvalue: 123",
      });
      const parsed = JSON.parse(result.json);
      expect(parsed.name).toBe("test");
      expect(parsed.value).toBe(123);
    });
  });

  describe("Case Converter", () => {
    test("should convert to uppercase", async () => {
      const result = await converters.caseConverter.run({
        text: "hello world",
        caseType: "upper",
      });
      expect(result.converted).toBe("HELLO WORLD");
    });

    test("should convert to lowercase", async () => {
      const result = await converters.caseConverter.run({
        text: "HELLO WORLD",
        caseType: "lower",
      });
      expect(result.converted).toBe("hello world");
    });

    test("should convert to camelCase", async () => {
      const result = await converters.caseConverter.run({
        text: "hello world",
        caseType: "camel",
      });
      expect(result.converted).toBe("helloWorld");
    });

    test("should convert to snake_case", async () => {
      const result = await converters.caseConverter.run({
        text: "hello world",
        caseType: "snake",
      });
      expect(result.converted).toBe("hello_world");
    });
  });
});
