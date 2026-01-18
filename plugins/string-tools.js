// Comprehensive string utilities plugin
const he = require('he');
const diacritics = require('diacritics');

function toTitleCase(str) {
  return str.replace(/\w\S*/g, (txt) => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase());
}

function toSentenceCase(str) {
  return str.replace(/([^.!?\n]\s*)([a-z])/g, (m, p1, p2) => p1 + p2.toUpperCase())
    .replace(/^\s*([a-z])/, (m, p1) => p1.toUpperCase());
}

function toCamelCase(str) {
  return str
    .replace(/[-_\.\s]+(.)?/g, (_, c) => (c ? c.toUpperCase() : ''))
    .replace(/^(.)/, (m, c) => c.toLowerCase());
}

function toPascalCase(str) {
  return str
    .replace(/[-_\.\s]+(.)?/g, (_, c) => (c ? c.toUpperCase() : ''))
    .replace(/^(.)/, (m, c) => c.toUpperCase());
}

function toSnakeCase(str) {
  return str.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
}

function toScreamingSnakeCase(str) {
  return toSnakeCase(str).toUpperCase();
}

function toKebabCase(str) {
  return str.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function toTrainCase(str) {
  return toKebabCase(str)
    .split('-')
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
    .join('-');
}

function toDotCase(str) {
  return str.trim().toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '');
}

function normalizeLineEndings(str, mode = 'LF') {
  if (mode === 'CRLF') return str.replace(/\r?\n/g, '\r\n');
  return str.replace(/\r\n/g, '\n');
}

function slugify(str) {
  return diacritics.remove(str)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function removeDiacritics(str) { return diacritics.remove(str); }

function removeAccents(str) { return removeDiacritics(str); }

function removePunctuation(str) { return str.replace(/[\p{P}\p{S}]/gu, ''); }

function removeEmojis(str) { return str.replace(/\p{Emoji_Presentation}|\p{Extended_Pictographic}/gu, ''); }

function keepOnlyDigits(str) { return (str.match(/\d+/g) || []).join(''); }

function keepOnlyLetters(str) { return (str.match(/[A-Za-z]+/g) || []).join(''); }

function removeNonAlphanumeric(str) { return str.replace(/[^a-zA-Z0-9]/g, ''); }

function reverseString(str) { return str.split('').reverse().join(''); }

function reverseWords(str) { return str.split(/(\s+)/).reverse().join('').trim(); }

function sortCharacters(str) { return str.split('').sort().join(''); }

function removeDuplicateCharacters(str) { return Array.from(new Set(str.split(''))).join(''); }

function normalizeSpaces(str) { return str.replace(/\s+/g, ' ').trim(); }

function tabsToSpaces(str, tabWidth = 2) { return str.replace(/\t/g, ' '.repeat(tabWidth)); }

function spacesToTabs(str, tabWidth = 2) { return str.replace(new RegExp(' {' + tabWidth + '}', 'g'), '\t'); }

function newlinesToSpaces(str) { return str.replace(/\r?\n/g, ' '); }

function trimBoth(str) { return str.trim(); }
function trimStart(str) { return str.replace(/^\s+/, ''); }
function trimEnd(str) { return str.replace(/\s+$/, ''); }

function base64Encode(str) { return Buffer.from(str, 'utf8').toString('base64'); }
function base64Decode(str) { return Buffer.from(str, 'base64').toString('utf8'); }

function urlEncode(str) { return encodeURIComponent(str); }
function urlDecode(str) { return decodeURIComponent(str); }

function htmlEncode(str) { return he.encode(str); }
function htmlDecode(str) { return he.decode(str); }

function unicodeEscape(str) {
  return str.split('').map((c) => '\\u' + ('0000' + c.charCodeAt(0).toString(16)).slice(-4)).join('');
}

function unicodeUnescape(str) {
  return str.replace(/\\u[0-9a-fA-F]{4}/g, (m) => String.fromCharCode(parseInt(m.slice(2), 16)));
}

function asciiToUnicode(str) { return str.split('').map((c) => c.charCodeAt(0)).join(' '); }
function unicodeToAscii(str) { return String.fromCharCode(...str.split(/\s+/).map(Number)); }

function findReplace(str, find, replace, flags = 'g') {
  const re = new RegExp(find, flags);
  return str.replace(re, replace);
}

function regexReplace(str, pattern, replace, flags = 'g') {
  const re = new RegExp(pattern, flags);
  return str.replace(re, replace);
}

function regexExtract(str, pattern, flags = 'g') {
  const re = new RegExp(pattern, flags);
  return str.match(re) || [];
}

function highlightMatches(str, pattern, flags = 'g') {
  const re = new RegExp(pattern, flags);
  return str.replace(re, (m) => `<<${m}>>`);
}

function stringToInt(str) { return parseInt((str || '').match(/-?\d+/) ? (str.match(/-?\d+/)[0]) : NaN, 10); }
function stringToFloat(str) { return parseFloat((str || '').match(/-?\d+(?:\.\d+)?/) ? (str.match(/-?\d+(?:\.\d+)?/)[0]) : NaN); }
function extractNumbers(str) { return (str.match(/-?\d+(?:\.\d+)?/g) || []).map(Number); }

function numberToWords(num) {
  // Minimal implementation using toLocaleString for now
  return Number(num).toLocaleString('en');
}

function wordsToNumber(str) {
  // Not implementing full natural language -> number; return NaN
  return NaN;
}

const hashing = require('crypto');
function md5(str) { return hashing.createHash('md5').update(str).digest('hex'); }
function sha1(str) { return hashing.createHash('sha1').update(str).digest('hex'); }
function sha256(str) { return hashing.createHash('sha256').update(str).digest('hex'); }
function sha512(str) { return hashing.createHash('sha512').update(str).digest('hex'); }
function hmac(str, key, algorithm = 'sha256') { return hashing.createHmac(algorithm, key).update(str).digest('hex'); }

function jsonEscape(str) { return JSON.stringify(str).slice(1, -1); }
function jsonUnescape(str) { try { return JSON.parse('"' + str.replace(/"/g, '\\"') + '"'); } catch { return str; } }
function sqlEscape(str) { return str.replace(/'/g, "''"); }
function shellEscape(str) { return `'${str.replace(/'/g, "'\\''")}'`; }
function regexEscape(str) { return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
function regexUnescape(str) { return str.replace(/\\([.*+?^${}()|[\]\\])/g, '$1'); }

module.exports = {
  // Case conversions
  toLower: { id: 'lowercase', name: 'Lowercase', category: 'case_conversion', description: 'Convert to lowercase', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: (text || '').toLowerCase() }) },
  toUpper: { id: 'uppercase', name: 'Uppercase', category: 'case_conversion', description: 'Convert to uppercase', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: (text || '').toUpperCase() }) },
  sentenceCase: { id: 'sentence-case', name: 'Sentence case', category: 'case_conversion', description: 'Convert to sentence case', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: toSentenceCase(text || '') }) },
  capitalizedCase: { id: 'capitalized-case', name: 'Capitalized case', category: 'case_conversion', description: 'Capitalize first letter', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: (text || '').charAt(0).toUpperCase() + (text || '').slice(1) }) },
  titleCase: { id: 'title-case', name: 'Title Case', category: 'case_conversion', description: 'Convert to Title Case', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: toTitleCase(text || '') }) },
  camelCase: { id: 'camel-case', name: 'camelCase', category: 'case_conversion', description: 'Convert to camelCase', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: toCamelCase(text || '') }) },
  pascalCase: { id: 'pascal-case', name: 'PascalCase', category: 'case_conversion', description: 'Convert to PascalCase', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: toPascalCase(text || '') }) },
  snakeCase: { id: 'snake-case', name: 'snake_case', category: 'case_conversion', description: 'Convert to snake_case', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: toSnakeCase(text || '') }) },
  screamingSnakeCase: { id: 'screaming-snake-case', name: 'SCREAMING_SNAKE_CASE', category: 'case_conversion', description: 'Convert to SCREAMING_SNAKE_CASE', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: toScreamingSnakeCase(text || '') }) },
  kebabCase: { id: 'kebab-case', name: 'kebab-case', category: 'case_conversion', description: 'Convert to kebab-case', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: toKebabCase(text || '') }) },
  trainCase: { id: 'train-case', name: 'Train-Case', category: 'case_conversion', description: 'Convert to Train-Case', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: toTrainCase(text || '') }) },
  dotCase: { id: 'dot-case', name: 'dot.case', category: 'case_conversion', description: 'Convert to dot.case', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: toDotCase(text || '') }) },

  // Whitespace & Formatting
  trimBoth: { id: 'trim-both', name: 'Trim (both sides)', category: 'whitespace_and_formatting', description: 'Trim whitespace both sides', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: trimBoth(text || '') }) },
  trimStart: { id: 'trim-start', name: 'Trim start', category: 'whitespace_and_formatting', description: 'Trim start', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: trimStart(text || '') }) },
  trimEnd: { id: 'trim-end', name: 'Trim end', category: 'whitespace_and_formatting', description: 'Trim end', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: trimEnd(text || '') }) },
  normalizeSpaces: { id: 'normalize-spaces', name: 'Normalize spaces', category: 'whitespace_and_formatting', description: 'Collapse multiple spaces to single', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: normalizeSpaces(text || '') }) },
  removeAllSpaces: { id: 'remove-all-spaces', name: 'Remove all spaces', category: 'whitespace_and_formatting', description: 'Remove all spaces', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: (text || '').replace(/\s+/g, '') }) },
  tabsToSpaces: { id: 'tabs-to-spaces', name: 'Tabs → spaces', category: 'whitespace_and_formatting', description: 'Convert tabs to spaces', inputs: [{ name: 'text', type: 'string' }, { name: 'tabWidth', type: 'number' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text, tabWidth = 2 }) => ({ result: tabsToSpaces(text || '', tabWidth) }) },
  spacesToTabs: { id: 'spaces-to-tabs', name: 'Spaces → tabs', category: 'whitespace_and_formatting', description: 'Convert spaces to tabs', inputs: [{ name: 'text', type: 'string' }, { name: 'tabWidth', type: 'number' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text, tabWidth = 2 }) => ({ result: spacesToTabs(text || '', tabWidth) }) },
  newlinesToSpaces: { id: 'newlines-to-spaces', name: 'Newlines → spaces', category: 'whitespace_and_formatting', description: 'Convert newlines to spaces', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: newlinesToSpaces(text || '') }) },
  normalizeLineEndings: { id: 'normalize-line-endings', name: 'Normalize line endings', category: 'whitespace_and_formatting', description: 'Normalize line endings to LF or CRLF', inputs: [{ name: 'text', type: 'string' }, { name: 'mode', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text, mode = 'LF' }) => ({ result: normalizeLineEndings(text || '', mode) }) },

  // Encoding / Decoding
  base64Encode: { id: 'base64-encode-tool', name: 'Base64 Encode', category: 'encoding_and_decoding', description: 'Base64 encode', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: base64Encode(text || '') }) },
  base64Decode: { id: 'base64-decode-tool', name: 'Base64 Decode', category: 'encoding_and_decoding', description: 'Base64 decode', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: base64Decode(text || '') }) },
  urlEncode: { id: 'url-encode', name: 'URL Encode', category: 'encoding_and_decoding', description: 'URL encode', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: urlEncode(text || '') }) },
  urlDecode: { id: 'url-decode', name: 'URL Decode', category: 'encoding_and_decoding', description: 'URL decode', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: urlDecode(text || '') }) },
  htmlEncode: { id: 'html-encode', name: 'HTML Encode', category: 'encoding_and_decoding', description: 'HTML encode', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: htmlEncode(text || '') }) },
  htmlDecode: { id: 'html-decode', name: 'HTML Decode', category: 'encoding_and_decoding', description: 'HTML decode', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: htmlDecode(text || '') }) },
  unicodeEscape: { id: 'unicode-escape', name: 'Unicode Escape', category: 'encoding_and_decoding', description: 'Escape as unicode', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: unicodeEscape(text || '') }) },
  unicodeUnescape: { id: 'unicode-unescape', name: 'Unicode Unescape', category: 'encoding_and_decoding', description: 'Unescape unicode', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: unicodeUnescape(text || '') }) },
  asciiToUnicode: { id: 'ascii-to-unicode', name: 'ASCII → Unicode', category: 'encoding_and_decoding', description: 'ASCII to unicode codes', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: asciiToUnicode(text || '') }) },
  unicodeToAscii: { id: 'unicode-to-ascii', name: 'Unicode → ASCII', category: 'encoding_and_decoding', description: 'Unicode codes to ASCII', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: unicodeToAscii(text || '') }) },

  // Character transformations
  reverseString: { id: 'reverse-string', name: 'Reverse string', category: 'character_transformations', description: 'Reverse entire string', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: reverseString(text || '') }) },
  reverseWords: { id: 'reverse-words', name: 'Reverse words', category: 'character_transformations', description: 'Reverse word order', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: reverseWords(text || '') }) },
  sortCharacters: { id: 'sort-characters', name: 'Sort characters', category: 'character_transformations', description: 'Sort characters alphabetically', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: sortCharacters(text || '') }) },
  removeDuplicateCharacters: { id: 'remove-duplicate-chars', name: 'Remove duplicate characters', category: 'character_transformations', description: 'Remove duplicate characters', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: removeDuplicateCharacters(text || '') }) },
  removeNonAlphanumeric: { id: 'remove-nonalphanumeric', name: 'Remove non-alphanumeric', category: 'character_transformations', description: 'Keep only letters and digits', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: removeNonAlphanumeric(text || '') }) },
  keepOnlyDigits: { id: 'keep-only-digits', name: 'Keep only digits', category: 'character_transformations', description: 'Remove everything but digits', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: keepOnlyDigits(text || '') }) },
  keepOnlyLetters: { id: 'keep-only-letters', name: 'Keep only letters', category: 'character_transformations', description: 'Remove everything but letters', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: keepOnlyLetters(text || '') }) },
  replaceCharacters: { id: 'replace-characters', name: 'Replace characters', category: 'character_transformations', description: 'Replace characters using simple replace', inputs: [{ name: 'text', type: 'string' }, { name: 'find', type: 'string' }, { name: 'replace', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text, find, replace }) => ({ result: (text || '').split(find || '').join(replace || '') }) },
  characterMapReplace: { id: 'character-map-replace', name: 'Character map replace', category: 'character_transformations', description: 'Bulk replace characters using map JSON', inputs: [{ name: 'text', type: 'string' }, { name: 'map', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text, map }) => { try { const m = JSON.parse(map || '{}'); let out = text || ''; Object.keys(m).forEach((k) => { out = out.split(k).join(m[k]); }); return { result: out }; } catch (e) { return { result: text || '', error: e.message }; } } },

  // Cleanup & Sanitization
  removePunctuation: { id: 'remove-punctuation', name: 'Remove punctuation', category: 'cleanup_and_sanitization', description: 'Remove punctuation characters', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: removePunctuation(text || '') }) },
  removeEmojis: { id: 'remove-emojis', name: 'Remove emojis', category: 'cleanup_and_sanitization', description: 'Strip emojis', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: removeEmojis(text || '') }) },
  removeDiacritics: { id: 'remove-diacritics', name: 'Remove diacritics', category: 'cleanup_and_sanitization', description: 'Remove accents and diacritics', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: removeDiacritics(text || '') }) },
  slugify: { id: 'slugify', name: 'Slugify string', category: 'cleanup_and_sanitization', description: 'Create URL-safe slug', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: slugify(text || '') }) },

  // Search & Replace
  findReplace: { id: 'find-replace', name: 'Find & replace', category: 'search_and_replace', description: 'Simple find & replace', inputs: [{ name: 'text', type: 'string' }, { name: 'find', type: 'string' }, { name: 'replace', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text, find, replace }) => ({ result: findReplace(text || '', find || '', replace || '') }) },
  regexReplace: { id: 'regex-replace', name: 'Regex replace', category: 'search_and_replace', description: 'Replace using regex', inputs: [{ name: 'text', type: 'string' }, { name: 'pattern', type: 'string' }, { name: 'replace', type: 'string' }, { name: 'flags', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text, pattern, replace, flags }) => ({ result: regexReplace(text || '', pattern || '', replace || '', flags || 'g') }) },
  regexExtract: { id: 'regex-extract', name: 'Regex extract matches', category: 'search_and_replace', description: 'Extract regex matches', inputs: [{ name: 'text', type: 'string' }, { name: 'pattern', type: 'string' }, { name: 'flags', type: 'string' }], outputs: [{ name: 'matches', type: 'array' }], run: async ({ text, pattern, flags }) => ({ matches: regexExtract(text || '', pattern || '', flags || 'g') }) },
  highlightMatches: { id: 'highlight-matches', name: 'Highlight matches', category: 'search_and_replace', description: 'Wrap matches for highlight', inputs: [{ name: 'text', type: 'string' }, { name: 'pattern', type: 'string' }, { name: 'flags', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text, pattern, flags }) => ({ result: highlightMatches(text || '', pattern || '', flags || 'g') }) },

  // Text <-> Numeric
  stringToInt: { id: 'string-to-int', name: 'String → Integer', category: 'text_numeric', description: 'Parse integer from text', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'number' }], run: async ({ text }) => ({ result: stringToInt(text || '') }) },
  stringToFloat: { id: 'string-to-float', name: 'String → Float', category: 'text_numeric', description: 'Parse float from text', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'number' }], run: async ({ text }) => ({ result: stringToFloat(text || '') }) },
  extractNumbers: { id: 'extract-numbers', name: 'Extract numbers from text', category: 'text_numeric', description: 'Extract numbers', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'numbers', type: 'array' }], run: async ({ text }) => ({ numbers: extractNumbers(text || '') }) },
  numberToWords: { id: 'number-to-words', name: 'Number → Words', category: 'text_numeric', description: 'Convert number to words (basic)', inputs: [{ name: 'number', type: 'number' }], outputs: [{ name: 'words', type: 'string' }], run: async ({ number }) => ({ words: numberToWords(number) }) },
  wordsToNumber: { id: 'words-to-number', name: 'Words → Number', category: 'text_numeric', description: 'Convert words to number (not implemented)', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'number' }], run: async ({ text }) => ({ result: wordsToNumber(text || '') }) },

  // Hashing
  md5: { id: 'md5', name: 'MD5', category: 'hashing', description: 'MD5 hash', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'hash', type: 'string' }], run: async ({ text }) => ({ hash: md5(text || '') }) },
  sha1: { id: 'sha1', name: 'SHA-1', category: 'hashing', description: 'SHA-1 hash', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'hash', type: 'string' }], run: async ({ text }) => ({ hash: sha1(text || '') }) },
  sha256: { id: 'sha256', name: 'SHA-256', category: 'hashing', description: 'SHA-256 hash', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'hash', type: 'string' }], run: async ({ text }) => ({ hash: sha256(text || '') }) },
  sha512: { id: 'sha512', name: 'SHA-512', category: 'hashing', description: 'SHA-512 hash', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'hash', type: 'string' }], run: async ({ text }) => ({ hash: sha512(text || '') }) },
  hmac: { id: 'hmac', name: 'HMAC', category: 'hashing', description: 'HMAC (with key)', inputs: [{ name: 'text', type: 'string' }, { name: 'key', type: 'string' }, { name: 'algorithm', type: 'string' }], outputs: [{ name: 'hash', type: 'string' }], run: async ({ text, key, algorithm = 'sha256' }) => ({ hash: hmac(text || '', key || '', algorithm) }) },

  // String escape
  jsonEscape: { id: 'json-escape', name: 'JSON string escape', category: 'escaping', description: 'Escape JSON string', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: jsonEscape(text || '') }) },
  jsonUnescape: { id: 'json-unescape', name: 'JSON string unescape', category: 'escaping', description: 'Unescape JSON string', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: jsonUnescape(text || '') }) },
  sqlEscape: { id: 'sql-escape', name: 'SQL string escape', category: 'escaping', description: 'Escape for SQL', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: sqlEscape(text || '') }) },
  shellEscape: { id: 'shell-escape', name: 'Shell escape', category: 'escaping', description: 'Escape for shell', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: shellEscape(text || '') }) },
  regexEscape: { id: 'regex-escape', name: 'Regex escape', category: 'escaping', description: 'Escape regex special chars', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: regexEscape(text || '') }) },
  regexUnescape: { id: 'regex-unescape', name: 'Regex unescape', category: 'escaping', description: 'Unescape regex escapes', inputs: [{ name: 'text', type: 'string' }], outputs: [{ name: 'result', type: 'string' }], run: async ({ text }) => ({ result: regexUnescape(text || '') }) },
};
