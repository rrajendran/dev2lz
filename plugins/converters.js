const yaml = require("js-yaml");
const { xml2json, json2xml } = require("xml-js");

const jsonToYaml = {
  id: "json-to-yaml",
  name: "JSON to YAML",
  category: "encoding_and_decoding",
  description: "Convert JSON to YAML format",
  inputs: [{ name: "json", type: "string" }],
  outputs: [{ name: "yaml", type: "string" }],
  run: async (input) => {
    const obj = JSON.parse(input.json);
    return { yaml: yaml.dump(obj) };
  },
};

const yamlToJson = {
  id: "yaml-to-json",
  name: "YAML to JSON",
  category: "encoding_and_decoding",
  description: "Convert YAML to JSON format",
  inputs: [{ name: "yaml", type: "string" }],
  outputs: [{ name: "json", type: "string" }],
  run: async (input) => {
    const obj = yaml.load(input.yaml);
    return { json: JSON.stringify(obj, null, 2) };
  },
};

const jsonToXml = {
  id: "json-to-xml",
  name: "JSON to XML",
  category: "encoding_and_decoding",
  description: "Convert JSON to XML format",
  inputs: [{ name: "json", type: "string" }],
  outputs: [{ name: "xml", type: "string" }],
  run: async (input) => {
    const obj = JSON.parse(input.json);
    const xml = json2xml(obj, { compact: true, spaces: 2 });
    return { xml };
  },
};

const xmlToJson = {
  id: "xml-to-json",
  name: "XML to JSON",
  category: "encoding_and_decoding",
  description: "Convert XML to JSON format",
  inputs: [{ name: "xml", type: "string" }],
  outputs: [{ name: "json", type: "string" }],
  run: async (input) => {
    const json = xml2json(input.xml, { compact: true, spaces: 2 });
    return { json };
  },
};

const base64Encode = {
  id: "base64-encode",
  name: "Base64 Encode",
  category: "encoding_and_decoding",
  description: "Encode text to Base64",
  inputs: [{ name: "text", type: "string" }],
  outputs: [{ name: "encoded", type: "string" }],
  run: async (input) => {
    const encoded = Buffer.from(input.text, "utf-8").toString("base64");
    return { encoded };
  },
};

const base64Decode = {
  id: "base64-decode",
  name: "Base64 Decode",
  category: "encoding_and_decoding",
  description: "Decode Base64 to text",
  inputs: [{ name: "encoded", type: "string" }],
  outputs: [{ name: "text", type: "string" }],
  run: async (input) => {
    const text = Buffer.from(input.encoded, "base64").toString("utf-8");
    return { text };
  },
};

const caseConverter = {
  id: "case-converter",
  name: "Case Converter",
  category: "case_conversion",
  description: "Convert text between different cases",
  inputs: [
    { name: "text", type: "string" },
    { name: "caseType", type: "string" },
  ],
  outputs: [{ name: "converted", type: "string" }],
  run: async (input) => {
    const { text, caseType } = input;
    let converted;

    switch (caseType) {
      case "upper":
        converted = text.toUpperCase();
        break;
      case "lower":
        converted = text.toLowerCase();
        break;
      case "title":
        converted = text.replace(
          /\w\S*/g,
          (txt) => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase(),
        );
        break;
      case "camel":
        converted = text
          .replace(/(?:^\w|[A-Z]|\b\w)/g, (word, index) =>
            index === 0 ? word.toLowerCase() : word.toUpperCase(),
          )
          .replace(/\s+/g, "");
        break;
      case "snake":
        converted = text.toLowerCase().replace(/\s+/g, "_");
        break;
      case "kebab":
        converted = text.toLowerCase().replace(/\s+/g, "-");
        break;
      default:
        converted = text;
    }

    return { converted };
  },
};

module.exports = {
  jsonToYaml,
  yamlToJson,
  jsonToXml,
  xmlToJson,
  base64Encode,
  base64Decode,
  caseConverter,
};
