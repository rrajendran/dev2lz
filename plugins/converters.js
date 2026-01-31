const yaml = require("js-yaml");
const { xml2json, json2xml, xml2js } = require("xml-js");
const { getToolMeta } = require("./string-tools");

const jsonToYaml = {
  id: "json-to-yaml",
  name: "JSON to YAML",
  category: "structure_conversion",
  description: "Convert JSON to YAML format",
  inputs: [{ name: "json", type: "string" }],
  outputs: [{ name: "yaml", type: "string" }],
  validate: async (input) => {
    if (!input || typeof input !== 'object') {
      throw new Error('Invalid input: expected an object');
    }

    if (!input.json || typeof input.json !== 'string' || !input.json.trim()) {
      throw new Error('Invalid JSON: must be a non-empty string');
    }

    try {
      JSON.parse(input.json);
      return { json: input.json };
    } catch (error) {
      throw new Error(`Invalid JSON: ${error.message}`);
    }
  },
  run: async (input) => {
    const obj = JSON.parse(input.json);
    return { yaml: yaml.dump(obj) };
  },
};

const yamlToJson = {
  id: "yaml-to-json",
  name: "YAML to JSON",
  category: "structure_conversion",
  description: "Convert YAML to JSON format",
  inputs: [{ name: "yaml", type: "string" }],
  outputs: [{ name: "json", type: "string" }],
  validate: async (input) => {
    if (!input || typeof input !== 'object') {
      throw new Error('Invalid input: expected an object');
    }

    if (!input.yaml || typeof input.yaml !== 'string' || !input.yaml.trim()) {
      throw new Error('Invalid YAML: must be a non-empty string');
    }

    try {
      const obj = yaml.load(input.yaml);
      if (obj === undefined || obj === null) {
        throw new Error('YAML parsing resulted in null or undefined');
      }
      return { yaml: input.yaml };
    } catch (error) {
      throw error;
    }
  },
  run: async (input) => {
    const obj = yaml.load(input.yaml);
    return { json: JSON.stringify(obj, null, 2) };
  },
};

const jsonToXml = {
  id: "json-to-xml",
  name: "JSON to XML",
  category: "structure_conversion",
  description: "Convert JSON to XML format",
  inputs: [{ name: "json", type: "string" }],
  outputs: [{ name: "xml", type: "string" }],
  validate: async (input) => {
    if (!input || typeof input !== 'object') {
      throw new Error('Invalid input: expected an object');
    }

    if (!input.json || typeof input.json !== 'string' || !input.json.trim()) {
      throw new Error('Invalid JSON: must be a non-empty string');
    }

    try {
      JSON.parse(input.json);
      return { json: input.json };
    } catch (error) {
      throw new Error(`Invalid JSON: ${error.message}`);
    }
  },
  run: async (input) => {
    const obj = JSON.parse(input.json);
    const xml = json2xml(obj, { compact: true, spaces: 2 });
    return { xml };
  },
};

const xmlToJson = {
  id: "xml-to-json",
  name: "XML to JSON",
  category: "structure_conversion",
  description: "Convert XML to JSON format",
  inputs: [{ name: "xml", type: "string" }],
  outputs: [{ name: "json", type: "string" }],
  validate: async (input) => {
    if (!input || typeof input !== 'object') {
      throw new Error('Invalid input: expected an object');
    }

    if (!input.xml || typeof input.xml !== 'string' || !input.xml.trim()) {
      throw new Error('Invalid XML: must be a non-empty string');
    }

    // Basic XML structure check
    const xml = input.xml.trim();
    if (!xml.includes('<') || !xml.includes('>')) {
      throw new Error('Invalid XML: must contain XML tags');
    }

    // Check for basic XML structure issues
    const openTags = xml.match(/<[^\/!][^>]*>/g) || [];
    const closeTags = xml.match(/<\/[^>]+>/g) || [];
    
    if (openTags.length === 0) {
      throw new Error('Invalid XML: no opening tags found');
    }

    return { xml: input.xml };
  },
  run: async (input) => {
    try {
      // Clean the XML first
      let xmlToParse = input.xml
        .replace(/<\?xml[^>]*\?>/gi, '') // Remove XML declarations
        .replace(/<!DOCTYPE[^>]*>/gi, '') // Remove DOCTYPE
        .replace(/<!--[\s\S]*?-->/g, '') // Remove comments
        .replace(/<\?[^>]*\?>/g, '') // Remove processing instructions
        .trim();
      
      // Try to find the main XML structure
      const firstOpenTag = xmlToParse.indexOf('<');
      const lastCloseTag = xmlToParse.lastIndexOf('>');
      
      if (firstOpenTag >= 0 && lastCloseTag > firstOpenTag) {
        xmlToParse = xmlToParse.substring(firstOpenTag, lastCloseTag + 1);
      }
      
      // Use xml2js with options to handle various XML formats
      const result = xml2js(xmlToParse, {
        compact: true,
        ignoreDeclaration: true,
        ignoreDoctype: true,
        ignoreComment: true,
        ignoreProcessingInstructions: true,
        ignoreTextNode: true,
        alwaysArray: false,
        alwaysChildren: false
      });
      
      // Convert to JSON string
      const json = JSON.stringify(result, null, 2);
      return { json };
    } catch (error) {
      throw new Error(`XML parsing failed: ${error.message}`);
    }
  },
};

const base64Encode = {
  id: "base64-encode",
  name: "Base64 Encode",
  category: "encoding_and_decoding",
  description: "Encode text to Base64",
  inputs: [{ name: "text", type: "string" }],
  outputs: [{ name: "encoded", type: "string" }],
  validate: async ({ text = "" }) => {
    const textStr = text !== undefined ? String(text) : '';
    return { text: textStr };
  },
  run: async (input) => {
    return { encoded: Buffer.from(input.text, "utf8").toString("base64") };
  },
};

const base64Decode = {
  id: "base64-decode",
  name: "Base64 Decode",
  category: "encoding_and_decoding",
  description: "Decode Base64 to text",
  inputs: [{ name: "encoded", type: "string" }],
  outputs: [{ name: "text", type: "string" }],
  validate: async ({ encoded = "" }) => {
    const encodedStr = encoded || '';
    if (encodedStr && typeof encodedStr === 'string' && encodedStr.trim()) {
      if (!/^[A-Za-z0-9+/=]*$/.test(encodedStr)) {
        throw new Error('Invalid Base64 string: contains invalid characters');
      }
    }
    return { encoded: encodedStr };
  },
  run: async (input) => {
    return { text: Buffer.from(input.encoded, "base64").toString("utf8") };
  },
};

module.exports = {
  jsonToYaml,
  yamlToJson,
  jsonToXml,
  xmlToJson,
  base64Encode,
  base64Decode,
};
