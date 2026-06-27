// Precompiled regular expressions for better performance
const REGEX_NORMALIZE_SPACES = /\s+/g;
const REGEX_TRIM_START = /^\s+/;
const REGEX_TRIM_END = /\s+$/;
const REGEX_NEWLINES_TO_SPACES = /\n/g;
const REGEX_NORMALIZE_LINE_ENDINGS_CRLF = /\r?\n/g;
const REGEX_REMOVE_ALL_SPACES = /\s/g;
const REGEX_EXTRACT_NUMBERS = /-?\d+(?:\.\d+)?/g;
const REGEX_SLUGIFY_CHARS = /[^a-zA-Z0-9 ]/g;
const REGEX_NON_ALPHANUMERIC = /[^a-zA-Z0-9]/g;
const REGEX_DIGITS = /\d+/g;
const REGEX_LETTERS = /[A-Za-z]+/g;
const REGEX_UNICODE_ESCAPE = /\\u[0-9a-fA-F]{4}/g;

const _ = require('lodash');
const str_case = require('stringcase');
const diacritics = require('diacritics');
const _slugify = require('slugify');
const he = require('he');
const shellQuote = require('shell-quote');
const escapeStringRegexp = require('escape-string-regexp');

// Load metadata for tool definitions
const metadata = require('./plugins-metadata.json');

/**
 * Get tool metadata by ID
 * @param {string} toolId - The tool's unique identifier
 * @returns {Object} The tool's metadata object containing id, name, category, description, etc.
 */
function getToolMeta(toolId) {
  // Search through all categories to find the tool
  for (const category of Object.keys(metadata)) {
    const categoryEntry = metadata[category];
    if (!categoryEntry || typeof categoryEntry !== 'object') continue;
    
    // Check if tool exists in this category
    if (categoryEntry[toolId]) {
      return categoryEntry[toolId];
    }
  }
  
  // Tool not found, return minimal metadata
  return { id: toolId, name: toolId, category: 'uncategorized' };
}

/**
 * Apply a transformation function while preserving whitespace structure
 * Newlines and tabs are protected and restored after the transformation
 * @param {string} str - The input string
 * @param {Function} transformFn - Function that transforms the string content
 * @returns {string} The transformed string with preserved whitespace
 */
function preserveWhitespace(str, transformFn) {
  if (!str) return str;
  
  // Split by newlines and tabs, preserving them in the structure
  const lines = str.split('\n');
  
  const transformedLines = lines.map(line => {
    // For each line, split by tabs and preserve them
    const parts = line.split(/(?=\t)/); // Split before tabs
    
    return parts.map(part => {
      if (part.startsWith('\t')) {
        // Keep the tab and transform the rest
        return '\t' + transformFn(part.slice(1));
      }
      return transformFn(part);
    }).join('');
  }).join('\n');
  
  return transformedLines;
}

/**
 * Validate tool input parameters
 * @param {Object} input - The input object from the tool
 * @param {Object} schema - Schema defining expected parameters and their types
 * @returns {Object} Validated and sanitized input object
 * @throws {Error} If validation fails
 */
function validateInput(input, schema) {
  if (!input || typeof input !== 'object') {
    throw new Error('Invalid input: expected an object');
  }

  const validated = {};
  
  for (const [key, config] of Object.entries(schema)) {
    const value = input[key];
    const { type, required = false, defaultValue } = config;
    
    // Check required fields
    if (required && (value === undefined || value === null)) {
      throw new Error(`Missing required parameter: ${key}`);
    }
    
    // Apply default value if not provided
    if (value === undefined || value === null) {
      validated[key] = defaultValue !== undefined ? defaultValue : (type === 'string' ? '' : null);
      continue;
    }
    
    // Type validation
    if (type === 'string') {
      validated[key] = String(value);
    } else if (type === 'number') {
      const num = Number(value);
      if (isNaN(num)) {
        throw new Error(`Invalid ${key}: must be a number`);
      }
      validated[key] = num;
    } else if (type === 'boolean') {
      validated[key] = Boolean(value);
    } else {
      validated[key] = value;
    }
  }
  
  return validated;
}

function toTitleCase(str) {
  return preserveWhitespace(str, (text) =>
    _.startCase(_.toLower(text)).replace(/ +/g, " "),
  );
}

function toSentenceCase(str) {
  if (!str) return "";
  return preserveWhitespace(str, (text) => {
    const trimmed = text.trim();
    if (!trimmed) return text;
    return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
  });
}

function toCapitalizedCase(str) {
  if (!str) return "";
  const s = String(str);

  // Split by lines to handle each line independently
  const lines = s.split(/(\r?\n)/);

  return lines
    .map((line) => {
      // If it's a newline, preserve it
      if (/^\r?\n$/.test(line)) return line;

      // For each line, preserve tabs but capitalize first letter
      const parts = line.split(/(\t+)/);
      let lineFirstLetterFound = false;

      return parts
        .map((part) => {
          // If it's tabs, preserve them
          if (/^\t+$/.test(part)) return part;

          // Capitalize first letter in this line, lowercase rest
          return part
            .split("")
            .map((char) => {
              if (/[a-zA-Z]/.test(char)) {
                if (!lineFirstLetterFound) {
                  lineFirstLetterFound = true;
                  return char.toUpperCase();
                }
                return char.toLowerCase();
              }
              return char;
            })
            .join("");
        })
        .join("");
    })
    .join("");
}

function toCamelCase(str) {
  return preserveWhitespace(str, (text) => _.camelCase(text));
}

function toPascalCase(str) {
  return preserveWhitespace(str, (text) => {
    return str_case.pascalcase(text);
  });
}

function toSnakeCase(str) {
  return preserveWhitespace(str, (text) => _.snakeCase(text));
}

function toScreamingSnakeCase(str) {
  return preserveWhitespace(str, (text) => _.snakeCase(text).toUpperCase());
}

function toKebabCase(str) {
  return preserveWhitespace(str, (text) => _.kebabCase(text));
}

function toTrainCase(str) {
  return preserveWhitespace(str, (text) =>
    _.startCase(_.toLower(text)).replace(/ +/g, "-"),
  );
}

function toDotCase(str) {
  return preserveWhitespace(str, (text) => str_case.dotcase(text));
}

function normalizeLineEndings(str, mode = "LF") {
  if (mode === "CRLF") return str.replace(REGEX_NORMALIZE_LINE_ENDINGS_CRLF, "\r\n");
  return str.replace(/\r\n/g, "\n");
}

function slugify(str) {
  if (!str) return "";
  return _slugify(str, { lower: true, remove: /[^a-zA-Z0-9 ]/g });
}

function removeDiacritics(str) {
  return diacritics.remove(str);
}

function removeAccents(str) {
  return removeDiacritics(str);
}

function removePunctuation(str) {
  return str.replace(/[!"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~]/g, "");
}

function removeEmojis(str) {
  return str.replace(/[\u{1F600}-\u{1F64F}]|[\u{1F300}-\u{1F5FF}]|[\u{1F680}-\u{1F6FF}]|[\u{1F1E0}-\u{1F1FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu, "");
}

function keepOnlyDigits(str) {
  return (str.match(REGEX_DIGITS) || []).join("");
}

function keepOnlyLetters(str) {
  return (str.match(REGEX_LETTERS) || []).join("");
}

function removeNonAlphanumeric(str) {
  return str.replace(REGEX_NON_ALPHANUMERIC, "");
}

function reverseString(str) {
  return Array.from(str).reverse().join("");
}

function reverseWords(str) {
  return str.split(/(\s+)/).reverse().join("").trim();
}

function sortCharacters(str) {
  return str.split("").sort().join("");
}

function removeDuplicateCharacters(str) {
  return Array.from(new Set(str.split(""))).join("");
}

function normalizeSpaces(str) {
  return str.replace(/\s+/g, " ").trim();
}

function tabsToSpaces(str, tabWidth = 1) {
  const width = Number.isInteger(tabWidth) && tabWidth > 0 ? tabWidth : 1;
  return str.replace(/\t/g, ' '.repeat(width));
}


function spacesToTabs(str, tabWidth = 2) {
  const width = Number.isInteger(tabWidth) && tabWidth > 0 ? tabWidth : 2;
  return str.replace(new RegExp(` {${width}}`, 'g'), '\t');
}

function newlinesToSpaces(str) {
  return str.replace(REGEX_NEWLINES_TO_SPACES, " ");
}

function trimBoth(str) {
  return str.trim();
}
function trimStart(str) {
  return str.replace(REGEX_TRIM_START, "");
}
function trimEnd(str) {
  return str.replace(REGEX_TRIM_END, "");
}

function base64Encode(str) {
  return Buffer.from(str, "utf8").toString("base64");
}
function base64Decode(str) {
  return Buffer.from(str, "base64").toString("utf8");
}

function urlEncode(str) {
  return encodeURIComponent(str);
}
function urlDecode(str) {
  return decodeURIComponent(str);
}

function htmlEncode(str) {
  return he.encode(str);
}
function htmlDecode(str) {
  return he.decode(str);
}

function unicodeEscape(str) {
  return str
    .split("")
    .map((c) => "\\u" + ("0000" + c.charCodeAt(0).toString(16)).slice(-4))
    .join("");
}

function unicodeUnescape(str) {
  return str.replace(REGEX_UNICODE_ESCAPE, (m) =>
    String.fromCharCode(parseInt(m.slice(2), 16)),
  );
}

function asciiToUnicode(str) {
  return str
    .split("")
    .map((c) => c.charCodeAt(0))
    .join(" ");
}
function unicodeToAscii(str) {
  return String.fromCharCode(...str.split(/\s+/).map(Number));
}

function findReplace(str, find, replace, flags = "g") {
  if (!find) return str;
  const re = new RegExp(find, flags);
  return str.replace(re, replace);
}

function regexReplace(str, pattern, replace, flags = "g") {
  const re = new RegExp(pattern, flags);
  return str.replace(re, replace);
}

function regexExtract(str, pattern, flags = "g") {
  const re = new RegExp(pattern, flags);
  return str.match(re) || [];
}

function highlightMatches(str, pattern, flags = "g") {
  const re = new RegExp(pattern, flags);
  return str.replace(re, (m) => `<mark>${m}</mark>`);
}

function stringToInt(str) {
  return parseInt((str || "").match(/-?\d+/) ? str.match(/-?\d+/)[0] : NaN, 10);
}
function stringToFloat(str) {
  return parseFloat(
    (str || "").match(/-?\d+(?:\.\d+)?/)
      ? str.match(/-?\d+(?:\.\d+)?/)[0]
      : NaN,
  );
}
function extractNumbers(str) {
  return (str.match(REGEX_EXTRACT_NUMBERS) || []).map(Number);
}

function numberToWords(num) {
  const a = [
    '', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
    'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'
  ];
  const b = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  const g = ['', 'thousand', 'million', 'billion', 'trillion'];

  function toWords(n) {
    if (n === 0) return 'zero';
    let str = '';
    for (let i = 0; n > 0; i++) {
      if (n % 1000 !== 0) {
        str = toHundreds(n % 1000) + g[i] + ' ' + str;
      }
      n = Math.floor(n / 1000);
    }
    return str.trim();
  }

  function toHundreds(n) {
    let str = '';
    if (n >= 100) {
      str += a[Math.floor(n / 100)] + ' hundred ';
      n %= 100;
    }
    if (n >= 20) {
      str += b[Math.floor(n / 10)] + ' ';
      n %= 10;
    }
    if (n > 0) {
      str += a[n] + ' ';
    }
    return str;
  }

  return toWords(Number(num));
}

function wordsToNumber(str) {
  // Not implementing full natural language -> number; return input
  return str;
}

const hashing = require("crypto");
function md5(str) {
  return hashing.createHash("md5").update(str).digest("hex");
}
function sha1(str) {
  return hashing.createHash("sha1").update(str).digest("hex");
}
function sha256(str) {
  return hashing.createHash("sha256").update(str).digest("hex");
}
function sha512(str) {
  return hashing.createHash("sha512").update(str).digest("hex");
}
function hmac(str, key, algorithm = "sha256") {
  return hashing.createHmac(algorithm, key).update(str).digest("hex");
}

function jsonEscape(str) {
  return JSON.stringify(str);
}
function jsonUnescape(str) {
  try {
    return JSON.parse(str);
  } catch {
    return str;
  }
}
function sqlEscape(str) {
  return str.replace(/\\/g, '\\\\').replace(/'/g, "''");
}
function shellEscape(str) {
  return shellQuote.quote([str]);
}
function shellUnescape(str) {
  if (str.startsWith("'") && str.endsWith("'")) {
    return str.slice(1, -1);
  }
  return str;
}
function regexEscape(str) {
  return escapeStringRegexp(str);
}
function regexUnescape(str) {
  return str.replace(/\\([.*+?^${}()|[\]\\])/g, "$1");
}

module.exports = {
  // Case conversions
  toLower: {
    ...getToolMeta("lowercase"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: (text || "").toLowerCase() }),
  },
  toUpper: {
    ...getToolMeta("uppercase"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: (text || "").toUpperCase() }),
  },
  sentenceCase: {
    ...getToolMeta("sentence-case"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: toSentenceCase(text || "") }),
  },
  capitalizedCase: {
    ...getToolMeta("capitalized-case"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: toCapitalizedCase(text || "") }),
  },
  titleCase: {
    ...getToolMeta("title-case"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: toTitleCase(text || "") }),
  },
  camelCase: {
    ...getToolMeta("camel-case"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: toCamelCase(text || "") }),
  },
  pascalCase: {
    ...getToolMeta("pascal-case"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: toPascalCase(text || "") }),
  },
  snakeCase: {
    ...getToolMeta("snake-case"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: toSnakeCase(text || "") }),
  },
  screamingSnakeCase: {
    ...getToolMeta("screaming-snake-case"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: toScreamingSnakeCase(text || "") }),
  },
  kebabCase: {
    ...getToolMeta("kebab-case"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: toKebabCase(text || "") }),
  },
  trainCase: {
    ...getToolMeta("train-case"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: toTrainCase(text || "") }),
  },
  dotCase: {
    ...getToolMeta("dot-case"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: toDotCase(text || "") }),
  },

  // Whitespace & Formatting
  trimBoth: {
    ...getToolMeta("trim-both"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: trimBoth(text || "") }),
  },
  trimStart: {
    ...getToolMeta("trim-start"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: trimStart(text || "") }),
  },
  trimEnd: {
    ...getToolMeta("trim-end"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: trimEnd(text || "") }),
  },
  normalizeSpaces: {
    ...getToolMeta("normalize-spaces"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: normalizeSpaces(text || "") }),
  },
  removeAllSpaces: {
    ...getToolMeta("remove-all-spaces"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: (text || "").replace(REGEX_REMOVE_ALL_SPACES, "") }),
  },
  tabsToSpaces: {
    ...getToolMeta("tabs-to-spaces"),
    inputs: [
      { name: "text", type: "string" },
      { name: "tabWidth", type: "number" },
    ],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text, tabWidth = 2 }) => ({
      result: tabsToSpaces(text || "", tabWidth),
    }),
  },
  spacesToTabs: {
    ...getToolMeta("spaces-to-tabs"),
    inputs: [
      { name: "text", type: "string" },
      { name: "tabWidth", type: "number" },
    ],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text, tabWidth = 2 }) => ({
      result: spacesToTabs(text || "", tabWidth),
    }),
  },
  newlinesToSpaces: {
    ...getToolMeta("newlines-to-spaces"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: newlinesToSpaces(text || "") }),
  },
  normalizeLineEndings: {
    ...getToolMeta("normalize-line-endings"),
    inputs: [
      { name: "text", type: "string" },
      { name: "mode", type: "string" },
    ],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text, mode = "LF" }) => ({
      result: normalizeLineEndings(text || "", mode),
    }),
  },

  // Encoding / Decoding
  base64Encode: {
    ...getToolMeta("base64-encode-tool"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: base64Encode(text || "") }),
  },
  base64Decode: {
    ...getToolMeta("base64-decode-tool"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: base64Decode(text || "") }),
  },
  urlEncode: {
    ...getToolMeta("url-encode"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: urlEncode(text || "") }),
  },
  urlDecode: {
    ...getToolMeta("url-decode"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: urlDecode(text || "") }),
  },
  htmlEncode: {
    ...getToolMeta("html-encode"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: htmlEncode(text || "") }),
  },
  htmlDecode: {
    ...getToolMeta("html-decode"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: htmlDecode(text || "") }),
  },
  unicodeEscape: {
    ...getToolMeta("unicode-escape"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: unicodeEscape(text || "") }),
  },
  unicodeUnescape: {
    ...getToolMeta("unicode-unescape"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: unicodeUnescape(text || "") }),
  },
  asciiToUnicode: {
    ...getToolMeta("ascii-to-unicode"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: asciiToUnicode(text || "") }),
  },
  unicodeToAscii: {
    ...getToolMeta("unicode-to-ascii"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: unicodeToAscii(text || "") }),
  },

  // Character transformations
  reverseString: {
    ...getToolMeta("reverse-string"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: reverseString(text || "") }),
  },
  reverseWords: {
    ...getToolMeta("reverse-words"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: reverseWords(text || "") }),
  },
  sortCharacters: {
    ...getToolMeta("sort-characters"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: sortCharacters(text || "") }),
  },
  removeDuplicateCharacters: {
    ...getToolMeta("remove-duplicate-characters"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({
      result: removeDuplicateCharacters(text || ""),
    }),
  },
  removeNonAlphanumeric: {
    ...getToolMeta("remove-non-alphanumeric"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: removeNonAlphanumeric(text || "") }),
  },
  keepOnlyDigits: {
    ...getToolMeta("keep-only-digits"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: keepOnlyDigits(text || "") }),
  },
  keepOnlyLetters: {
    ...getToolMeta("keep-only-letters"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: keepOnlyLetters(text || "") }),
  },
  replaceCharacters: {
    ...getToolMeta("replace-characters"),
    inputs: [
      { name: "text", type: "string" },
      { name: "find", type: "string" },
      { name: "replace", type: "string" },
    ],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text, find, replace }) => ({
      result: (text || "").split(find || "").join(replace || ""),
    }),
  },
  characterMapReplace: {
    ...getToolMeta("character-map-replace"),
    inputs: [
      { name: "text", type: "string" },
      { name: "map", type: "string" },
    ],
    outputs: [{ name: "result", type: "string" }],
    validate: async (input) => {
      const { text, map } = input;
      
      // Validate text parameter
      if (typeof text !== 'string' && text !== undefined) {
        throw new Error('Text parameter must be a string');
      }
      
      // Validate map parameter
      if (!map || typeof map !== 'string') {
        throw new Error('Map parameter must be a non-empty JSON string');
      }

      // Parse and validate JSON structure
      let mapObject;
      try {
        mapObject = JSON.parse(map);
      } catch (parseError) {
        throw new Error(`Invalid JSON in map parameter: ${parseError.message}`);
      }
      
      if (typeof mapObject !== 'object' || mapObject === null || Array.isArray(mapObject)) {
        throw new Error('Map must be a valid JSON object');
      }

      return { text: text || "", map: mapObject };
    },
    run: async ({ text, map }) => {
      try {
        let out = text || "";
        Object.keys(map).forEach((k) => {
          out = out.split(k).join(map[k]);
        });
        return { result: out };
      } catch (e) {
        return { 
          result: text || "", 
          error: e.message || String(e)
        };
      }
    },
  },

  // Cleanup & Sanitization
  removePunctuation: {
    ...getToolMeta("remove-punctuation"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: removePunctuation(text || "") }),
  },
  removeEmojis: {
    ...getToolMeta("remove-emojis"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: removeEmojis(text || "") }),
  },
  removeDiacritics: {
    ...getToolMeta("remove-diacritics"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: removeDiacritics(text || "") }),
  },
  slugify: {
    ...getToolMeta("slugify"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: slugify(text || "") }),
  },

  // Search & Replace
  findReplace: {
    ...getToolMeta("find-replace"),
    inputs: [
      { name: "text", type: "string" },
      { name: "find", type: "string" },
      { name: "replace", type: "string" },
    ],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text, find, replace }) => ({
      result: findReplace(text || "", find || "", replace || ""),
    }),
  },
  regexReplace: {
    ...getToolMeta("regex-replace"),
    inputs: [
      { name: "text", type: "string" },
      { name: "pattern", type: "string" },
      { name: "replace", type: "string" },
      { name: "flags", type: "string" },
    ],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text, pattern, replace, flags }) => ({
      result: regexReplace(
        text || "",
        pattern || "",
        replace || "",
        flags || "g",
      ),
    }),
  },
  regexExtract: {
    ...getToolMeta("regex-extract"),
    inputs: [
      { name: "text", type: "string" },
      { name: "pattern", type: "string" },
      { name: "flags", type: "string" },
    ],
    outputs: [{ name: "matches", type: "array" }],
    run: async ({ text, pattern, flags }) => ({
      matches: regexExtract(text || "", pattern || "", flags || "g"),
    }),
  },
  highlightMatches: {
    ...getToolMeta("highlight-matches"),
    inputs: [
      { name: "text", type: "string" },
      { name: "pattern", type: "string" },
      { name: "flags", type: "string" },
    ],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text, pattern, flags }) => ({
      result: highlightMatches(text || "", pattern || "", flags || "g"),
    }),
  },

  // Text <-> Numeric
  stringToInt: {
    ...getToolMeta("string-to-int"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "number" }],
    run: async ({ text }) => ({ result: stringToInt(text || "") }),
  },
  stringToFloat: {
    ...getToolMeta("string-to-float"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "number" }],
    run: async ({ text }) => ({ result: stringToFloat(text || "") }),
  },
  extractNumbers: {
    ...getToolMeta("extract-numbers"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "numbers", type: "array" }],
    run: async ({ text }) => ({ numbers: extractNumbers(text || "") }),
  },
  numberToWords: {
    ...getToolMeta("number-to-words"),
    inputs: [{ name: "number", type: "number" }],
    outputs: [{ name: "words", type: "string" }],
    run: async ({ number }) => ({ words: numberToWords(number) }),
  },
  wordsToNumber: {
    ...getToolMeta("words-to-number"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "number" }],
    run: async ({ text }) => ({ result: wordsToNumber(text || "") }),
  },

  // Hashing
  md5: {
    ...getToolMeta("md5"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: md5(text || "") }),
  },
  sha1: {
    ...getToolMeta("sha1"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: sha1(text || "") }),
  },
  sha256: {
    ...getToolMeta("sha256"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: sha256(text || "") }),
  },
  sha512: {
    ...getToolMeta("sha512"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: sha512(text || "") }),
  },
  hmac: {
    ...getToolMeta("hmac"),
    inputs: [
      { name: "text", type: "string" },
      { name: "key", type: "string" },
      { name: "algorithm", type: "string" },
    ],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text, key, algorithm = "sha256" }) => ({
      result: hmac(text || "", key || "", algorithm),
    }),
  },

  // String escape
  jsonEscape: {
    ...getToolMeta("json-string-escape"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: jsonEscape(text || "") }),
  },
  jsonUnescape: {
    ...getToolMeta("json-string-unescape"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: jsonUnescape(text || "") }),
  },
  sqlEscape: {
    ...getToolMeta("sql-string-escape"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: sqlEscape(text || "") }),
  },
  shellEscape: {
    ...getToolMeta("shell-escape"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: shellEscape(text || "") }),
  },
  shellUnescape: {
    ...getToolMeta("shell-unescape"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: shellUnescape(text || "") }),
  },
  regexEscape: {
    ...getToolMeta("regex-escape"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: regexEscape(text || "") }),
  },
  regexUnescape: {
    ...getToolMeta("regex-unescape"),
    inputs: [{ name: "text", type: "string" }],
    outputs: [{ name: "result", type: "string" }],
    run: async ({ text }) => ({ result: regexUnescape(text || "") }),
  },
};

// Export shared utilities for other plugins
module.exports.getToolMeta = getToolMeta;
module.exports.preserveWhitespace = preserveWhitespace;
module.exports.validateInput = validateInput;
