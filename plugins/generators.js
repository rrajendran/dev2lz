const { v4: uuidv4 } = require("uuid");
const crypto = require("crypto");

const uuidGenerator = {
  id: "uuid-generator",
  name: "UUID Generator",
  category: "text_numeric",
  description: "Generate UUIDs (v4)",
  inputs: [{ name: "count", type: "number" }],
  outputs: [{ name: "uuids", type: "array" }],
  run: async (input) => {
    const count = input.count || 1;
    const uuids = Array.from({ length: count }, () => uuidv4());
    return { uuids };
  },
};

const nanoidGenerator = {
  id: "nanoid-generator",
  name: "NanoID Generator",
  category: "text_numeric",
  description: "Generate NanoIDs",
  inputs: [
    { name: "count", type: "number" },
    { name: "size", type: "number" },
  ],
  outputs: [{ name: "ids", type: "array" }],
  run: async (input) => {
    const { nanoid } = await import("nanoid");
    const count = input.count || 1;
    const size = input.size || 21;
    const ids = Array.from({ length: count }, () => nanoid(size));
    return { ids };
  },
};

const jwtGenerator = {
  id: "jwt-generator",
  name: "JWT Generator",
  category: "encoding_and_decoding",
  description: "Generate and decode JWT tokens",
  inputs: [
    { name: "payload", type: "object" },
    { name: "secret", type: "string" },
  ],
  outputs: [{ name: "token", type: "string" }],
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
  id: "jwt-decoder",
  name: "JWT Decoder",
  category: "encoding_and_decoding",
  description: "Decode JWT tokens",
  inputs: [{ name: "token", type: "string" }],
  outputs: [
    { name: "header", type: "object" },
    { name: "payload", type: "object" },
  ],
  run: async (input) => {
    const parts = input.token.split(".");
    if (parts.length !== 3) {
      throw new Error("Invalid JWT token");
    }

    const header = JSON.parse(
      Buffer.from(parts[0], "base64url").toString("utf-8"),
    );
    const payload = JSON.parse(
      Buffer.from(parts[1], "base64url").toString("utf-8"),
    );

    return { header, payload };
  },
};

const hashGenerator = {
  id: "hash-generator",
  name: "Hash Generator",
  category: "hashing",
  description: "Generate hash values (MD5, SHA1, SHA256, SHA512)",
  inputs: [
    { name: "text", type: "string" },
    { name: "algorithm", type: "string" },
  ],
  outputs: [{ name: "hash", type: "string" }],
  run: async (input) => {
    const algorithm = input.algorithm || "sha256";
    const hash = crypto.createHash(algorithm).update(input.text).digest("hex");
    return { hash };
  },
};

const passwordGenerator = {
  id: "password-generator",
  name: "Password Generator",
  category: "text_numeric",
  description: "Generate secure random passwords",
  inputs: [
    { name: "length", type: "number" },
    { name: "includeSymbols", type: "boolean" },
    { name: "includeNumbers", type: "boolean" },
    { name: "includeUppercase", type: "boolean" },
  ],
  outputs: [{ name: "password", type: "string" }],
  run: async (input) => {
    const length = input.length || 16;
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

    const password = Array.from(crypto.randomFillSync(new Uint8Array(length)))
      .map((x) => charset[x % charset.length])
      .join("");

    return { password };
  },
};

const loremIpsumGenerator = {
  id: "lorem-ipsum",
  name: "Lorem Ipsum Generator",
  category: "text_numeric",
  description: "Generate Lorem Ipsum placeholder text",
  inputs: [
    { name: "paragraphs", type: "number" },
    { name: "wordsPerParagraph", type: "number" },
  ],
  outputs: [{ name: "text", type: "string" }],
  run: async (input) => {
    const paragraphs = input.paragraphs || 3;
    const wordsPerParagraph = input.wordsPerParagraph || 50;

    const words = [
      "lorem",
      "ipsum",
      "dolor",
      "sit",
      "amet",
      "consectetur",
      "adipiscing",
      "elit",
      "sed",
      "do",
      "eiusmod",
      "tempor",
      "incididunt",
      "ut",
      "labore",
      "et",
      "dolore",
      "magna",
      "aliqua",
    ];

    const result = Array.from({ length: paragraphs }, () => {
      const paragraph = Array.from({ length: wordsPerParagraph }, () => {
        return words[Math.floor(Math.random() * words.length)];
      }).join(" ");
      return paragraph.charAt(0).toUpperCase() + paragraph.slice(1) + ".";
    }).join("\n\n");

    return { text: result };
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
