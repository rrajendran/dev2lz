const xmlFormatter = require("xml-formatter");

const jsonFormatter = {
  id: "json-formatter",
  name: "JSON Formatter",
  category: "whitespace_and_formatting",
  description: "Format and validate JSON",
  inputs: [{ name: "json", type: "string" }],
  outputs: [{ name: "formatted", type: "string" }],
  run: async (input) => {
    try {
      const obj = JSON.parse(input.json);
      const formatted = JSON.stringify(obj, null, 2);
      return { formatted, valid: true };
    } catch (error) {
      return {
        formatted: input.json,
        valid: false,
        error: error && error.message ? error.message : String(error),
      };
    }
  },
};

const xmlFormatterTool = {
  id: "xml-formatter",
  name: "XML Formatter",
  category: "whitespace_and_formatting",
  description: "Format and beautify XML",
  inputs: [{ name: "xml", type: "string" }],
  outputs: [{ name: "formatted", type: "string" }],
  run: async (input) => {
    try {
      const formatted = xmlFormatter(input.xml, {
        indentation: "  ",
        collapseContent: true,
      });
      return { formatted };
    } catch (error) {
      return {
        formatted: input.xml,
        error: error && error.message ? error.message : String(error),
      };
    }
  },
};

const sqlFormatter = {
  id: "sql-formatter",
  name: "SQL Formatter",
  category: "whitespace_and_formatting",
  description: "Format SQL queries",
  inputs: [{ name: "sql", type: "string" }],
  outputs: [{ name: "formatted", type: "string" }],
  run: async (input) => {
    // Simple SQL formatter (can be enhanced with sql-formatter package)
    let formatted = input.sql;
    const keywords = [
      "SELECT",
      "FROM",
      "WHERE",
      "JOIN",
      "LEFT JOIN",
      "RIGHT JOIN",
      "INNER JOIN",
      "ON",
      "AND",
      "OR",
      "ORDER BY",
      "GROUP BY",
      "HAVING",
      "LIMIT",
      "OFFSET",
      "INSERT INTO",
      "VALUES",
      "UPDATE",
      "SET",
      "DELETE FROM",
    ];

    keywords.forEach((keyword) => {
      const regex = new RegExp(`\\b${keyword}\\b`, "gi");
      formatted = formatted.replace(regex, `\n${keyword}`);
    });

    formatted = formatted
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
      .join("\n");

    return { formatted };
  },
};

const htmlFormatter = {
  id: "html-formatter",
  name: "HTML Formatter",
  category: "whitespace_and_formatting",
  description: "Format and beautify HTML",
  inputs: [{ name: "html", type: "string" }],
  outputs: [{ name: "formatted", type: "string" }],
  run: async (input) => {
    // Simple HTML formatter
    let formatted = input.html;
    let indent = 0;
    const indentSize = 2;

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
  },
};

const markdownFormatter = {
  id: "markdown-formatter",
  name: "Markdown Formatter",
  category: "whitespace_and_formatting",
  description: "Format Markdown text",
  inputs: [{ name: "markdown", type: "string" }],
  outputs: [{ name: "formatted", type: "string" }],
  run: async (input) => {
    // Simple markdown formatting
    let formatted = input.markdown;

    // Normalize line endings
    formatted = formatted.replace(/\r\n/g, "\n");

    // Remove trailing whitespace
    formatted = formatted
      .split("\n")
      .map((line) => line.trimEnd())
      .join("\n");

    // Ensure single blank line between blocks
    formatted = formatted.replace(/\n{3,}/g, "\n\n");

    return { formatted };
  },
};

module.exports = {
  jsonFormatter,
  xmlFormatterTool,
  sqlFormatter,
  htmlFormatter,
  markdownFormatter,
};
