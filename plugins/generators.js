const { v4: uuidv4 } = require("uuid");
const crypto = require("crypto");
const { getToolMeta } = require("./string-tools");
const LoremIpsum = require("lorem-ipsum").LoremIpsum;
const uuidGenerator = {
  ...getToolMeta("uuid-generator"),
  inputs: [{ name: "count", type: "number" }],
  outputs: [{ name: "uuids", type: "array" }],
  validate: async (input) => {
    if (!input || typeof input !== 'object') {
      throw new Error('Invalid input: expected an object');
    }

    const count = Math.max(1, Math.min(100, parseInt(input.count) || 1)); // Limit to 1-100

    if (isNaN(count)) {
      throw new Error('Invalid count: must be a number');
    }

    return { count };
  },
  run: async (input) => {
    const uuids = Array.from({ length: input.count }, () => uuidv4());
    return { uuids };
  },
};

const nanoidGenerator = {
  ...getToolMeta("nanoid-generator"),
  inputs: [
    { name: "count", type: "number" },
    { name: "size", type: "number" },
  ],
  outputs: [{ name: "ids", type: "array" }],
  validate: async (input) => {
    if (!input || typeof input !== 'object') {
      throw new Error('Invalid input: expected an object');
    }

    const count = Math.max(1, Math.min(100, parseInt(input.count) || 1)); // Limit to 1-100
    const size = Math.max(8, Math.min(128, parseInt(input.size) || 21)); // Limit to 8-128

    if (isNaN(count) || isNaN(size)) {
      throw new Error('Invalid parameters: count and size must be numbers');
    }

    return { count, size };
  },
  run: async (input) => {
    const { nanoid } = await import("nanoid");
    const ids = Array.from({ length: input.count }, () => nanoid(input.size));
    return { ids };
  },
};

const jwtGenerator = {
  ...getToolMeta("jwt-generator"),
  inputs: [
    { name: "payload", type: "object" }
  ],
  outputs: [{ name: "token", type: "string" }],
  validate: async (input) => {
    if (!input || typeof input !== 'object') {
      throw new Error('Invalid input: expected an object');
    }

    if (!input.payload || typeof input.payload !== 'object') {
      throw new Error('Invalid payload: must be an object');
    }

    if (!input.secret || typeof input.secret !== 'string' || input.secret.length < 8) {
      throw new Error('Invalid secret: must be a string with at least 8 characters');
    }

    return { payload: input.payload, secret: input.secret };
  },
  run: async (input) => {
    const header = { alg: "HS256", typ: "JWT" };
    const encodedHeader = Buffer.from(JSON.stringify(header)).toString(
      "base64url",
    );
    const encodedPayload = Buffer.from(JSON.stringify(input.payload)).toString(
      "base64url",
    );

    const signature = crypto
      .createHmac("sha256", input.secret)
      .update(`${encodedHeader}.${encodedPayload}`)
      .digest("base64url");

    const token = `${encodedHeader}.${encodedPayload}.${signature}`;
    return { token };
  },
};

const jwtDecoder = {
  ...getToolMeta("jwt-decoder"),
  inputs: [{ name: "token", type: "string" }],
  outputs: [
    { name: "header", type: "object" },
    { name: "payload", type: "object" },
  ],
  validate: async (input) => {
    if (!input || typeof input !== 'object') {
      throw new Error('Invalid input: expected an object');
    }

    if (!input.token || typeof input.token !== 'string' || !input.token.trim()) {
      throw new Error('Invalid token: must be a non-empty string');
    }

    const parts = input.token.split(".");
    if (parts.length !== 3) {
      throw new Error("Invalid JWT token: must have 3 parts separated by dots");
    }

    // Validate each part can be decoded
    if (parts.some(part => !part || part.length === 0)) {
      throw new Error('Invalid JWT token: contains empty parts');
    }

    return { token: input.token, parts };
  },
  run: async (input) => {
    const header = JSON.parse(
      Buffer.from(input.parts[0], "base64url").toString("utf-8"),
    );
    const payload = JSON.parse(
      Buffer.from(input.parts[1], "base64url").toString("utf-8"),
    );

    return { header, payload };
  },
};

const getAvailableHashes = () => {
  const hashes = crypto.getHashes();
  // Standard ones we want to prioritize/ensure
  const standard = ['sha256', 'sha512', 'md5', 'sha1', 'sha224', 'sha384', 'sha3-256', 'sha3-512'];

  // Filter hashes to remove RSA- prefixed ones and other internal ones if needed
  const available = hashes.filter(h => !h.includes('RSA') && !h.includes('WithRSA') && !h.includes('id-rsassa'));

  // Create a unique set, putting standard ones first
  const set = new Set([...standard.filter(s => available.includes(s)), ...available.sort()]);
  return Array.from(set);
};

const hashGenerator = {
  ...getToolMeta("hash-generator"),
  inputs: [
    { name: "text", type: "string" },
    {
      name: "algorithm",
      type: "string",
      description: "Hash Algorithm",
      default: "sha256",
      options: getAvailableHashes()
    },
  ],
  outputs: [{ name: "hash", type: "string" }],
  validate: async (input) => {
    if (!input || typeof input !== 'object') {
      throw new Error('Invalid input: expected an object');
    }

    const text = input.text !== undefined ? String(input.text) : '';
    if (!text || text.trim().length === 0) {
      throw new Error('Input text is required. Please enter the text you want to hash.');
    }

    const algorithm = input.algorithm || "sha256";
    const available = crypto.getHashes();

    if (!available.includes(algorithm.toLowerCase())) {
      throw new Error(`Invalid or unsupported algorithm: "${algorithm}". Supported: ${getAvailableHashes().slice(0, 10).join(', ')}...`);
    }

    return { text: text.trim(), algorithm: algorithm.toLowerCase() };
  },
  run: async (input) => {
    try {
      const hash = crypto.createHash(input.algorithm).update(input.text).digest("hex");
      return { hash };
    } catch (err) {
      throw new Error(`Hash generation failed for ${input.algorithm}: ${err.message}`);
    }
  },
};

const passwordGenerator = {
  ...getToolMeta("password-generator"),
  inputs: [
    {
      name: "count",
      type: "number",
      description: "Number of Passwords",
      default: 1,
      min: 1,
      max: 100
    },
    {
      name: "length",
      type: "number",
      description: "Password Length",
      default: 16,
      min: 4,
      max: 256
    },
    {
      name: "includeUppercase",
      type: "boolean",
      description: "Include Uppercase Letters (A-Z)",
      default: true
    },
    {
      name: "includeNumbers",
      type: "boolean",
      description: "Include Numbers (0-9)",
      default: true
    },
    {
      name: "includeSymbols",
      type: "boolean",
      description: "Include Symbols (!@#$...)",
      default: false
    },
  ],
  outputs: [{ name: "password", type: "string" }],
  validate: async (input) => {
    if (!input || typeof input !== 'object') {
      throw new Error('Invalid input: expected an object');
    }

    const count = Math.max(1, Math.min(100, parseInt(input.count) || 1)); // Limit to 1-100
    const length = Math.max(4, Math.min(256, parseInt(input.length) || 16)); // Limit to 4-256

    if (isNaN(count) || isNaN(length)) {
      throw new Error('Invalid parameters: count and length must be numbers');
    }

    let charset = "abcdefghijklmnopqrstuvwxyz";

    if (input.includeUppercase !== false) {
      charset += "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    }
    if (input.includeNumbers !== false) {
      charset += "0123456789";
    }
    if (input.includeSymbols) {
      charset += "!@#$%^&*()_+-=[]{}|;:,.<>?";
    }

    if (charset.length === 0) {
      throw new Error('Invalid configuration: at least one character type must be included');
    }

    return { count, length, charset };
  },
  run: async (input) => {
    const passwords = [];

    for (let i = 0; i < input.count; i++) {
      const password = Array.from(crypto.randomFillSync(new Uint8Array(input.length)))
        .map((x) => input.charset[x % input.charset.length])
        .join("");
      passwords.push(password);
    }

    // Return passwords joined by newlines
    return { password: passwords.join('\n') };
  },
};

const loremIpsumGenerator = {
  ...getToolMeta("lorem-ipsum"),
  inputs: [
    { name: "paragraphs", type: "number" },
    { name: "wordsPerParagraph", type: "number" },
  ],
  outputs: [{ name: "text", type: "string" }],
  validate: async (input) => {
    if (!input || typeof input !== 'object') {
      throw new Error('Invalid input: expected an object');
    }

    const paragraphs = Math.max(1, Math.min(50, parseInt(input.paragraphs) || 3)); // Limit to 1-50
    const wordsPerParagraph = Math.max(5, Math.min(500, parseInt(input.wordsPerParagraph) || 50)); // Limit to 5-500

    if (isNaN(paragraphs) || isNaN(wordsPerParagraph)) {
      throw new Error('Invalid parameters: paragraphs and wordsPerParagraph must be numbers');
    }

    return { paragraphs, wordsPerParagraph };
  },
  run: async (input) => {
    const paragraphsCount = input.paragraphs || 1;
    const wordsPerParagraph = input.wordsPerParagraph || 50;

    const lorem = new LoremIpsum({
      sentencesPerParagraph: {
        max: Math.max(1, Math.ceil(wordsPerParagraph / 10) + 2),
        min: Math.max(1, Math.ceil(wordsPerParagraph / 10) - 2)
      },
      wordsPerSentence: {
        max: 15,
        min: 5
      }
    });

    const paragraphs = [];
    for (let i = 0; i < paragraphsCount; i++) {
      paragraphs.push(lorem.generateParagraphs(1));
    }

    return { text: paragraphs.join('\n\n') };
  },
};

module.exports = {
  uuidGenerator,
  nanoidGenerator,
  jwtGenerator,
  jwtDecoder,
  hashGenerator,
  passwordGenerator,
  loremIpsumGenerator,
};
