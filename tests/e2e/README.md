# End-to-End Tests

This directory contains comprehensive Playwright E2E tests for the Dev2lz application, organized by tool category.

## Test Structure

The E2E tests are organized into separate files based on functionality:

### 1. **case-conversion.spec.js** (19 tests)
Tests for all case conversion tools:
- Lowercase, Uppercase
- Sentence case, Capitalized case, Title Case
- camelCase, PascalCase
- snake_case, SCREAMING_SNAKE_CASE
- kebab-case, Train-Case, dot.case
- Edge cases: hyphens, mixed input, special characters, numbers

### 2. **encoding-decoding.spec.js** (20 tests)
Tests for encoding and decoding operations:
- **Base64**: Encode, Decode, special characters, roundtrip
- **URL**: Encode, Decode, special characters, email addresses, roundtrip
- **HTML**: Encode, Decode, entities, quotes, roundtrip
- **Unicode**: Escape, Unescape, emoji support
- Edge cases: empty input, multiline, symbols

### 3. **structure-conversion.spec.js** (18 tests)
Tests for data format conversions:
- **JSON ↔ YAML**: Basic objects, nested structures, arrays, booleans, null
- **JSON ↔ XML**: Basic objects, nested objects, arrays, numbers
- Roundtrip conversion validation
- Edge cases: empty objects, formatting

### 4. **formatters.spec.js** (18 tests)
Tests for code and markup formatters:
- **JSON**: Format, Minify, nested objects, arrays, numbers
- **XML**: Format, Minify, nested elements, attributes, self-closing tags
- **SQL**: Format queries, JOINs, multiple statements
- **HTML**: Format, Minify, nested elements
- **Markdown**: Format structure
- Edge cases: empty objects, multiple statements

### 5. **whitespace-formatting.spec.js** (19 tests)
Tests for whitespace and line ending operations:
- **Trim**: Both sides, start only, end only
- **Spaces**: Normalize, remove all, tabs to spaces, spaces to tabs
- **Line endings**: Newlines to spaces, normalize line endings
- Edge cases: multiline, empty input, mixed content, preserving internal spaces

### 6. **generators.spec.js** (19 tests)
Tests for generation tools:
- **UUID**: v4 format validation, uniqueness, GUID
- **Nano ID**: Format validation, uniqueness
- **Passwords**: Random password generation, variety, uniqueness
- **Hashing**: MD5, SHA-1, SHA-256, SHA-512 (format, consistency, uniqueness)
- **Lorem Ipsum**: Text generation, word count
- **Random Numbers**: Generation, variety
- **Timestamp**: Current time validation

### 7. **app.spec.js** (Original general tests)
General application functionality tests:
- App initialization and UI elements
- Sidebar toggle
- Settings management
- File operations
- About dialog

## Running E2E Tests

### Run all E2E tests:
```bash
npm run test:e2e
```

### Run specific category:
```bash
npx playwright test tests/e2e/case-conversion.spec.js
npx playwright test tests/e2e/encoding-decoding.spec.js
npx playwright test tests/e2e/structure-conversion.spec.js
npx playwright test tests/e2e/formatters.spec.js
npx playwright test tests/e2e/whitespace-formatting.spec.js
npx playwright test tests/e2e/generators.spec.js
npx playwright test tests/e2e/app.spec.js
```

### Run in headed mode (see browser):
```bash
npx playwright test --headed
```

### Debug mode:
```bash
npx playwright test --debug
```

### Run specific test:
```bash
npx playwright test -g "Lowercase conversion"
```

## Test Coverage

### Total E2E Tests: **113+ tests**
- Case Conversion: 19 tests
- Encoding/Decoding: 20 tests
- Structure Conversion: 18 tests
- Formatters: 18 tests
- Whitespace: 19 tests
- Generators: 19 tests
- General App: 8 tests

## Test Approach

Each category test file follows a consistent pattern:

1. **Setup**: Launch Electron app or fallback to Chromium with compiled HTML
2. **Helper Function**: `runTool(toolName, inputText)` handles:
   - Clearing input editor
   - Typing input text
   - Selecting tool from sidebar
   - Retrieving output text
3. **Tests**: Each test validates specific conversion functionality
4. **Cleanup**: Close app/browser after all tests

## Browser Support

Tests support both:
- **Electron**: Full app testing (default in local environment)
- **Chromium Fallback**: Static HTML testing (used in CI/GitHub Actions)

The fallback ensures tests run reliably in CI environments where Electron may have sandbox issues.

## Edge Cases Covered

- Empty input
- Special characters and symbols
- Unicode and emoji
- Multiline text
- Numbers mixed with text
- Nested structures
- Roundtrip conversions (encode → decode)
- Format preservation
- Whitespace handling

## Continuous Integration

Tests are designed to run in CI environments with:
- Headless mode by default
- Sandbox flags disabled for Linux/CI
- Chromium fallback for reliability
- Timeout configurations for slower environments

## Debugging Failed Tests

If tests fail:

1. **Run in headed mode** to see browser:
   ```bash
   npx playwright test --headed tests/e2e/case-conversion.spec.js
   ```

2. **Use debug mode** for step-by-step execution:
   ```bash
   npx playwright test --debug tests/e2e/case-conversion.spec.js
   ```

3. **Check screenshots** (if configured):
   ```bash
   npx playwright show-report
   ```

4. **Verify app is compiled**:
   ```bash
   npm run compile:views
   ```

## Adding New Tests

To add tests for a new category:

1. Create new file: `tests/e2e/category-name.spec.js`
2. Copy the setup/teardown boilerplate from existing files
3. Use the `runTool()` helper function (shared helper at `tests/e2e/helpers/runTool.js`)
4. Add comprehensive tests for each tool in the category
5. Update this README with the new category

## Best Practices

- ✅ Test both basic and edge cases
- ✅ Validate output format and content
- ✅ Test uniqueness for generators
- ✅ Test consistency for deterministic operations
- ✅ Test roundtrip conversions where applicable
- ✅ Use descriptive test names
- ✅ Keep tests independent (no shared state)
- ✅ Use appropriate timeouts and waits
