# Plugin System

## Overview

The plugin system is configured through `plugins-metadata.json`, which contains metadata for all tools including an `enabled` flag.

## Structure

Each tool has the following metadata structure:

```json
{
  "category-name": {
    "tool-id": {
      "id": "tool-id",
      "name": "Display Name",
      "category": "category-name",
      "description": "Tool description",
      "enabled": true
    }
  }
}
```

## Categories

- **formatters**: JSON, XML, SQL, HTML, Markdown formatters
- **structure_conversion**: JSON ↔ YAML, JSON ↔ XML converters
- **generators**: UUID, NanoID, JWT, Password, Lorem Ipsum generators
- **case_conversion**: Lowercase, Uppercase, CamelCase, SnakeCase, KebabCase, etc.
- **whitespace**: Trim, normalize spaces, tabs/spaces conversion
- **encoding_and_decoding**: Base64, URL, HTML, Unicode encoding/decoding
- **character_transformations**: Reverse, sort, remove duplicates, character replacement
- **cleanup_and_sanitization**: Remove punctuation, emojis, diacritics, slugify
- **search_and_replace**: Find & replace, regex operations
- **text_numeric**: String to number conversions, number extraction
- **hashing**: MD5, SHA1, SHA256, SHA512, HMAC
- **escaping**: JSON, SQL, Shell, Regex escaping/unescaping

## Enabling/Disabling Tools

To disable a tool:

1. Open `plugins/plugins-metadata.json`
2. Find the tool by its ID
3. Set `enabled: false`

```json
{
  "formatters": {
    "sql-formatter": {
      "id": "sql-formatter",
      "name": "SQL Formatter",
      "category": "formatters",
      "description": "Format SQL queries using sql-formatter library",
      "enabled": false  // This tool will not appear in UI or run tests
    }
  }
}
```

## Effect on UI

Tools with `enabled: false` will:
- Not appear in the tool sidebar
- Not be accessible via the UI
- Be filtered out by `plugin-manager.js` during registration

## Effect on Tests

Tests use conditional execution helpers from `tests/test-utils.js`:

- `describeIfEnabled(toolId, description, fn)` - Only runs describe block if tool is enabled
- `testIfEnabled(toolId, description, fn)` - Only runs test if tool is enabled
- `isToolEnabled(toolId)` - Checks if a tool is enabled

Example:

```javascript
const { describeIfEnabled, testIfEnabled } = require('../test-utils');

describeIfEnabled('json-formatter', 'JSON Formatter', () => {
  testIfEnabled('json-formatter', 'should format valid JSON', async () => {
    // Test code
  });
});
```

When `enabled: false`, the test will be skipped automatically.

## Adding New Tools

1. Add tool metadata to `plugins-metadata.json` in the appropriate category
2. Implement the tool in the corresponding plugin file (e.g., `formatters.js`, `generators.js`)
3. Export the tool with the same ID as in metadata
4. Create tests using `describeIfEnabled` and `testIfEnabled`
5. The tool will automatically appear in the UI and run tests when `enabled: true`

## Plugin Manager

The `plugin-manager.js` reads from `plugins-metadata.json` and:

- Filters tools by `enabled` flag during registration
- Provides `getToolMetadata(toolId)` to lookup tool metadata
- Returns `enabled` property in `getAllTools()` for IPC communication
- Exports `pluginsMetadata` for test utilities

## Best Practices

1. Always set `enabled: true` for production-ready tools
2. Use `enabled: false` for:
   - Tools under development
   - Deprecated tools
   - Tools with known issues
   - Experimental features
3. Update tests to use conditional helpers when adding new tools
4. Keep metadata synchronized with actual plugin implementations
