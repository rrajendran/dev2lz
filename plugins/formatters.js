const xmlFormatter = require("xml-formatter");
const yaml = require("js-yaml");
const { marked } = require("marked");
const { getToolMeta } = require("./string-tools");

const jsonFormatter = {
  id: "json-formatter",
  name: "JSON Formatter",
  category: "formatters",
  description: "Format and validate JSON",
  inputs: [
    { name: "json", type: "string" },
    { name: "indent", type: "number", description: "Indentation spaces", default: 2, min: 0, max: 10 }
  ],
  outputs: [{ name: "formatted", type: "string" }],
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
      throw error;
    }
  },
  run: async (input) => {
    try {
      // console.log("Input received for JSON formatting." + JSON.stringify(input.key()));
      const obj = JSON.parse(input.json);
      const indent = typeof input.indent === "number" ? input.indent : 2;
      console.log("Using indent:", input.indent);
      const formatted = JSON.stringify(obj, null, indent);
      return { formatted, valid: true };
    } catch (error) {
      return {
        formatted: input.json || '',
        valid: false,
        error: error && error.message ? error.message : String(error),
      };
    }
  },
};

const yamlFormatter = {
  id: "yaml-formatter",
  name: "YAML Formatter",
  category: "formatters",
  description: "Format and validate YAML",
  inputs: [
    { name: "yaml", type: "string" },
    { name: "indent", type: "number", description: "Indentation spaces", default: 2, min: 0, max: 10 }
  ],
  outputs: [{ name: "formatted", type: "string" }],
  validate: async (input) => {
    if (!input || typeof input !== 'object') {
      throw new Error('Invalid input: expected an object');
    }

    if (!input.yaml || typeof input.yaml !== 'string' || !input.yaml.trim()) {
      throw new Error('Invalid YAML: must be a non-empty string');
    }

    // For YAML, we allow invalid YAML to proceed to run, where it will be handled
    return { yaml: input.yaml };
  },
  run: async (input) => {
    try {
      const obj = yaml.load(input.yaml);
      const indent = typeof input.indent === "number" ? input.indent : 2;
      const formatted = yaml.dump(obj, { indent });
      return { formatted, valid: true };
    } catch (error) {
      return {
        formatted: input.yaml || '',
        valid: false,
        error: error && error.message ? error.message : String(error),
      };
    }
  },
};

const xmlFormatterTool = {
  id: "xml-formatter",
  name: "XML Formatter",
  category: "formatters",
  description: "Format and beautify XML",
  inputs: [
    { name: "xml", type: "string" },
    { name: "indent", type: "string", description: "Indentation string", default: "  ", options: ["  ", "    ", "\t"] }
  ],
  outputs: [{ name: "formatted", type: "string" }],
  validate: async (input) => {
    if (!input || typeof input !== 'object') {
      throw new Error('Invalid input: expected an object');
    }

    if (!input.xml || typeof input.xml !== 'string' || !input.xml.trim()) {
      throw new Error('Invalid XML: must be a non-empty string');
    }

    return { xml: input.xml };
  },
  run: async (input) => {
    try {
      const indent = input.indent || "  ";
      const formatted = xmlFormatter(input.xml, {
        indentation: indent,
        collapseContent: true,
      });
      return { formatted };
    } catch (error) {
      return {
        formatted: input.xml || '',
        error: error && error.message ? error.message : String(error),
      };
    }
  },
};

const sqlFormatterLib = require("sql-formatter");

const sqlFormatter = {
  id: "sql-formatter",
  name: "SQL Formatter",
  category: "formatters",
  description: "Format SQL queries using sql-formatter library",
  inputs: [
    { name: "sql", type: "string" },
    {
      name: "dialect",
      type: "string",
      description: "SQL dialect (e.g., sql, mysql, postgresql, spark, sqlite, db2, plsql)",
      default: "sql",
      options: ["sql", "mysql", "postgresql", "spark", "sqlite", "db2", "plsql"],
    },
    {
      name: "uppercase",
      type: "boolean",
      description: "Uppercase keywords",
      default: true,
    },
    {
      name: "indent",
      type: "string",
      description: "Indentation characters",
      default: "  ",
      options: ["  ", "    ", "\t"],
    },
    {
      name: "linesBetweenQueries",
      type: "number",
      description: "Number of lines between separate queries",
      default: 2,
    },
  ],
  outputs: [{ name: "formatted", type: "string" }],
  validate: async (input) => {
    if (!input || typeof input !== 'object') {
      throw new Error('Invalid input: expected an object');
    }

    const sql = input.sql || "";
    if (!sql.trim()) {
      throw new Error('Invalid SQL: must be a non-empty string');
    }

    return { sql };
  },
  run: async (input) => {
    try {
      const dialect = input.dialect || input.dialect === 0 ? input.dialect : "sql";
      const uppercase = typeof input.uppercase === "boolean" ? input.uppercase : true;
      const indent = typeof input.indent === "string" ? input.indent : "  ";
      const linesBetweenQueries =
        typeof input.linesBetweenQueries === "number" ? input.linesBetweenQueries : 2;

      const options = {
        language: dialect,
        uppercase: uppercase,
        indent: indent,
        linesBetweenQueries: linesBetweenQueries,
      };

      const formatted = sqlFormatterLib.format(input.sql, options);
      return { formatted };
    } catch (error) {
      return {
        formatted: input.sql,
        error: error && error.message ? error.message : String(error),
      };
    }
  },
};

const htmlFormatter = {
  id: "html-formatter",
  name: "HTML Formatter",
  category: "formatters",
  description: "Format and beautify HTML",
  inputs: [
    { name: "html", type: "string" },
    { name: "indentSize", type: "number", description: "Indentation size", default: 2, min: 0, max: 10 }
  ],
  outputs: [{ name: "formatted", type: "string" }],
  validate: async (input) => {
    if (!input || typeof input !== 'object') {
      throw new Error('Invalid input: expected an object');
    }

    const html = input.html || '';
    if (!html.trim()) {
      throw new Error('Invalid HTML: must be a non-empty string');
    }

    return { html };
  },
  run: async (input) => {
    try {
      // Simple HTML formatter
      let formatted = input.html;
      let indent = 0;
      const indentSize = typeof input.indentSize === "number" ? input.indentSize : 2;

    formatted = formatted
      .replace(/>\s*</g, ">\n<")
      .split("\n")
      .map((line) => {
        const trimmed = line.trim();
        if (trimmed.startsWith("</")) {
          indent = Math.max(0, indent - 1);
        }

        const indented = " ".repeat(indent * indentSize) + trimmed;

        if (
          trimmed.startsWith("<") &&
          !trimmed.startsWith("</") &&
          !trimmed.endsWith("/>")
        ) {
          indent++;
        }

        return indented;
      })
      .join("\n");

    return { formatted };
    } catch (error) {
      return {
        formatted: input.html || '',
        error: error && error.message ? error.message : String(error),
      };
    }
  },
};

const markdownFormatter = {
  id: "markdown-formatter",
  name: "Markdown Formatter",
  category: "formatters",
  description: "Format Markdown text and render Mermaid diagrams",
  inputs: [{ name: "markdown", type: "string" }],
  outputs: [{ name: "formatted", type: "string" }],
  validate: async (input) => {
    if (!input || typeof input !== 'object') {
      throw new Error('Invalid input: expected an object');
    }

    const markdown = input.markdown || '';
    if (!markdown.trim()) {
      throw new Error('Invalid Markdown: must be a non-empty string');
    }

    return { markdown };
  },
  run: async (input) => {
    try {
      let formatted = input.markdown;

      // Normalize line endings
      formatted = formatted.replace(/\r\n/g, "\n");

      // Remove trailing whitespace per line
      formatted = formatted
        .split("\n")
        .map((line) => line.trimEnd())
        .join("\n");

      // Ensure single blank line between blocks
      formatted = formatted.replace(/\n{3,}/g, "\n\n");

      // Render HTML using marked, preserving mermaid code blocks for client-side rendering
      const renderer = new marked.Renderer();
      renderer.code = function ({ text, lang }) {
        if (lang === 'mermaid') {
          // Robustly strip markdown fences if they were incorrectly included in the text
          // This handles cases where the closing backticks were misparsed as part of the content
          const cleanedText = text.replace(/^`{3,}/, '').replace(/`{3,}\s*$/, '');
          const escaped = cleanedText
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
          return `<pre class="mermaid">${escaped}</pre>`;
        }
        const escaped = text
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');
        const langAttr = lang ? ` class="language-${lang}"` : '';
        return `<pre><code${langAttr}>${escaped}</code></pre>`;
      };

      const rendered = marked(formatted, { renderer });

      return { formatted, rendered };
    } catch (error) {
      return {
        formatted: input.markdown || '',
        error: error && error.message ? error.message : String(error),
      };
    }
  },
};

module.exports = {
  jsonFormatter,
  yamlFormatter,
  xmlFormatterTool,
  sqlFormatter,
  htmlFormatter,
  markdownFormatter,
};
