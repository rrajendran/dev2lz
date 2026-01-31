# Test Structure

This directory contains tests organized by functionality categories. The tests are structured to provide comprehensive coverage of all tool categories in the Dev2lz application.

## Test Files by Category

### Unit Tests (`tests/unit/`)

#### 1. **case-conversion.test.js**
Tests for all case conversion tools:
- Lowercase
- Uppercase  
- Sentence case
- Title Case
- camelCase
- PascalCase
- snake_case
- SCREAMING_SNAKE_CASE
- kebab-case
- Train-Case
- dot.case

#### 2. **encoding-decoding.test.js**
Tests for encoding and decoding operations:
- Base64 encoding/decoding
- URL encoding/decoding
- HTML encoding/decoding
- Unicode escape/unescape
- ASCII/Unicode conversion

#### 3. **formatters.test.js**
Tests for formatting tools:
- JSON Formatter
- XML Formatter
- SQL Formatter
- HTML Formatter
- Markdown Formatter

#### 4. **structure-conversion.test.js**
Tests for structural data conversions:
- JSON to YAML
- YAML to JSON
- JSON to XML
- XML to JSON
- Roundtrip conversions

#### 5. **whitespace-formatting.test.js**
Tests for whitespace and text formatting:
- Trim operations (both, start, end)
- Space normalization
- Tab/space conversion
- Line ending normalization

#### 6. **generators.test.js**
Tests for generator tools:
- UUID Generator
- Password Generator
- Hash Generator (MD5, SHA1, SHA256, SHA512)
- Lorem Ipsum Generator

#### 7. **plugin-manager.test.js**
Tests for plugin manager infrastructure:
- Plugin registration
- Tool discovery
- Tool execution
- Category organization

### Integration Tests (`tests/`)

#### **plugin-manager.test.js**
High-level integration tests for the plugin system.

### E2E Tests (`tests/e2e/`)

#### **app.spec.js**
End-to-end tests for the Electron application UI and workflows.

## Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run E2E tests
npm run test:e2e
```

## Test Coverage

Each test file focuses on a specific category of tools, ensuring:
- ✅ Basic functionality verification
- ✅ Edge case handling
- ✅ Error condition testing
- ✅ Data integrity validation
- ✅ Roundtrip conversion testing (where applicable)

## Adding New Tests

When adding new tools or features:

1. Identify the appropriate category test file
2. Add test cases under the relevant `describe` block
3. Follow the existing test naming pattern: "should [expected behavior]"
4. Include edge cases and error scenarios
5. Ensure tests are isolated and don't depend on other tests

## Test Organization Benefits

The category-based organization provides:
- **Better maintainability**: Related tests are grouped together
- **Easier navigation**: Find tests by functionality
- **Clear coverage**: Each category has dedicated test coverage
- **Scalability**: Easy to add new tools within existing categories
- **Documentation**: Test structure mirrors app structure
