# Dev2lz – Production Requirements (Electron)

## Purpose

This document replaces the prior high-level notes with a complete, production-ready requirements and engineering spec for `Dev2lz`, a cross-platform Electron desktop app of developer utilities (converters, formatters, generators). The goal is to guide design, implementation, packaging, testing, and release.

---

## High-level Goals

- Ship a fast, offline-first, privacy-preserving developer utility desktop app.
- Provide a modular, extensible architecture so new tools (converters/formatters/generators) can be added as plugins.
- Deliver a polished, accessible UI with a small footprint and native-like behavior on macOS, Windows, and Linux.
- Ensure secure distribution, reproducible builds, and automated CI/CD with signed artifacts.

---

## Core Features (MVP)

- Converters: JSON ↔ YAML ↔ XML, CSV ↔ JSON, Base64, Timestamp ↔ Date, case converters.
- Formatters: JSON validator/beautifier, XML formatter, SQL formatter, HTML/CSS/JS prettify, Markdown formatting.
- Generators: UUID/NanoID, JWT encode/decode, hash calculators, password generator, lorem ipsum, test-data generator.
- UX: Sidebar, command palette (quick open), favorites, recent items, multi-tab editor panes using Monaco.
- Themes: Light and dark themes with system theme sync and per-app override.
- Offline-first: All transforms run locally; no network calls unless user opts in for updates/telemetry.

---

## Core Plugin Implementation

The application uses a modular plugin architecture managed by [plugin-manager.js](plugin-manager.js). The plugin system allows for easy addition and management of tools across three categories: converters, formatters, and generators.

### Plugin Manager Architecture

- **PluginManager class**: Central registry for all tools
- **registerBuiltInPlugins()**: Auto-registers all built-in plugins on initialization
- **registerTool(tool)**: Registers individual tools with the system
- **getAllTools()**: Returns metadata for all registered tools
- **runTool(toolId, input)**: Executes a specific tool with given input

### Built-in Plugins

#### Converters ([plugins/converters.js](plugins/converters.js))
- **json-to-yaml**: Convert JSON to YAML format
- **yaml-to-json**: Convert YAML to JSON format
- **json-to-xml**: Convert JSON to XML format
- **xml-to-json**: Convert XML to JSON format
- **base64-encode**: Encode text to Base64
- **base64-decode**: Decode Base64 to text
- **case-converter**: Convert text between different cases (upper, lower, title, camel, snake, kebab)

#### Formatters ([plugins/formatters.js](plugins/formatters.js))
- **json-formatter**: Format and validate JSON with error handling
- **xml-formatter**: Format and beautify XML with configurable indentation
- **sql-formatter**: Format SQL queries with keyword highlighting
- **html-formatter**: Format and beautify HTML with proper indentation
- **markdown-formatter**: Format Markdown text with normalized line endings

#### Generators ([plugins/generators.js](plugins/generators.js))
- **uuid-generator**: Generate UUIDs (v4) with configurable count
- **nanoid-generator**: Generate NanoIDs with custom size
- **jwt-generator**: Generate JWT tokens with HS256 algorithm
- **jwt-decoder**: Decode JWT tokens to header and payload
- **hash-generator**: Generate hash values (MD5, SHA1, SHA256, SHA512)
- **password-generator**: Generate secure random passwords with customizable options
- **lorem-ipsum**: Generate Lorem Ipsum placeholder text with configurable paragraphs

### Plugin Interface

Each plugin implements the following structure:
```javascript
{
  id: string,           // Unique identifier
  name: string,         // Display name
  category: string,     // 'converter', 'formatter', or 'generator'
  description: string,  // Brief description
  inputs: Array,        // Input schema definitions
  outputs: Array,       // Output schema definitions
  run: async (input) => {} // Async execution function
}
```

---

## Architecture & Tech Stack

- Electron (main + renderer separation). Keep main process minimal; most logic in renderer or worker processes.
- Frontend: Pug templates for HTML generation.
- Editor: Monaco Editor for multi-language editing and formatting capabilities.
- Build: Pug CLI for template compilation.
- Background tasks: use Node worker threads or Electron child processes for heavy CPU-bound conversions.
- Persistence: use JSON file storage via lowdb (lightweight, no native compilation required) for settings and state.
- Auto-update: electron-updater with a secure release channel (signed artifacts, AWS S3/GitHub Releases).

---

## Modular Plugin System

- Define a plugin API: `registerTool({ id, name, icon, inputs, outputs, run(args) })`.
- Plugins can be built-in (bundled) or external (installed from local path or verified registry).
- Isolation: run plugin code in a sandboxed worker process to protect main process and UI.

---

## UI & UX Requirements

- Layout: resizable sidebar, command palette (Cmd/Ctrl+K), main editor area with tabs, status bar.
- Editor integrations: syntax highlighting, language-specific formatting, code folding.
- Keyboard-first: full keyboard shortcuts, customizable key bindings.
- Accessibility: WCAG 2.1 AA, ARIA roles, screen reader compatibility.
- Localization: strings externalized; support for multiple languages; ability to change language from settings.

---

## Security & Privacy

- Default: No telemetry or analytics. Any opt-in telemetry must be explicit, transparent, and opt-in only.
- Secrets: Avoid storing sensitive user data; if storing, encrypt using OS keychain (Keytar) or platform keystore.
- Auto-update: verify signed update artifacts, prefer differential updates.
- Sandbox risky operations (external plugin code) in separate processes with restricted privileges.

---

## Packaging & Distribution

- Code signing: macOS (Developer ID), Windows (EV code signing), Linux (AppImage, Snap, deb/rpm with upstream signing guidance).
- Build targets: macOS (dmg + signed installer), Windows (msi/NSIS with signed exe), Linux (AppImage and deb/rpm).
- Auto-updates: use electron-updater with provider configuration for GitHub Releases or private S3.

---

## Release & CI/CD

- Repository workflows (GitHub Actions recommended):
  - PR checks: lint, unit tests, type-check, build.
  - Release pipeline: build artifacts for each platform in reproducible environment, sign artifacts, publish to release channel.
  - Canary/beta channel support via release tags.
- Security: run dependency scanning, SAST, container image scanning for builds.

---

## Build & Deploy

### Prerequisites

- Node.js 18+ (LTS recommended)
- npm or yarn
- Platform-specific requirements:
  - macOS: Xcode Command Line Tools
  - Windows: Visual Studio Build Tools or Visual Studio 2019+
  - Linux: build-essential, libgtk-3-dev

### Development Setup

```bash
# Clone repository
git clone <repository-url>
cd dev2lz

# Install dependencies
npm install

# Start development server
npm run dev
```

### Build Commands

```bash
# Development build
npm run build:dev

# Production build (all platforms)
npm run build

# Platform-specific builds
npm run build:mac      # macOS dmg
npm run build:win      # Windows installer
npm run build:linux    # Linux AppImage/deb/rpm

# Build with code signing (requires certificates)
npm run build:release
```

### Code Signing Setup

#### macOS
- Obtain Apple Developer ID certificate
- Configure environment variables:
  ```bash
  export CSC_LINK=/path/to/certificate.p12
  export CSC_KEY_PASSWORD=certificate_password
  export APPLE_ID=your_apple_id
  export APPLE_ID_PASSWORD=app_specific_password
  ```

#### Windows
- Obtain code signing certificate (EV recommended)
- Configure in electron-builder.json:
  ```json
  {
    "win": {
      "certificateFile": "path/to/certificate.pfx",
      "certificatePassword": "password"
    }
  }
  ```

#### Linux
- GPG signing for deb/rpm packages
- Configure GPG key in CI/CD environment

### Deployment Pipeline

#### GitHub Actions Workflow

```yaml
# .github/workflows/release.yml
name: Build and Release

on:
  push:
    tags:
      - 'v*'

jobs:
  build:
    strategy:
      matrix:
        os: [macos-latest, windows-latest, ubuntu-latest]
    
    runs-on: ${{ matrix.os }}
    
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: 18
      
      - run: npm ci
      - run: npm test
      - run: npm run build:release
      
      - name: Upload artifacts
        uses: actions/upload-artifact@v3
        with:
          name: ${{ matrix.os }}-build
          path: dist/
```

### Auto-Update Configuration

#### electron-updater setup
```javascript
// main.js
const { autoUpdater } = require('electron-updater');

autoUpdater.checkForUpdatesAndNotify();

autoUpdater.on('update-available', (info) => {
  // Notify user
});

autoUpdater.on('update-downloaded', (info) => {
  // Prompt user to restart
});
```

#### Update Server Configuration
- **GitHub Releases** (recommended for open source):
  - Automatic detection via `package.json` repository field
  - Artifacts uploaded via GitHub Actions

- **Custom S3/CDN**:
  ```json
  {
    "publish": [{
      "provider": "s3",
      "bucket": "your-bucket",
      "region": "us-east-1"
    }]
  }
  ```

### Release Process

1. **Version Bump**: Update version in `package.json`
2. **Changelog**: Update CHANGELOG.md with release notes
3. **Tag Release**: Create git tag `v1.0.0`
4. **Push Tag**: `git push origin v1.0.0`
5. **CI Build**: GitHub Actions builds and signs all platforms
6. **Publish**: Artifacts published to GitHub Releases
7. **Notify**: Auto-updater notifies existing users

### Environment Variables

Required for production builds:
```bash
# Signing
CSC_LINK=<certificate_path>
CSC_KEY_PASSWORD=<password>

# macOS Notarization
APPLE_ID=<apple_id>
APPLE_ID_PASSWORD=<app_specific_password>

# Update Server
GH_TOKEN=<github_token>          # For GitHub Releases
AWS_ACCESS_KEY_ID=<key>          # For S3
AWS_SECRET_ACCESS_KEY=<secret>   # For S3

# Optional Telemetry
SENTRY_DSN=<sentry_dsn>
```

### Build Verification

```bash
# Verify build artifacts
npm run verify-build

# Test installer on each platform
# macOS: Install .dmg and test app launch
# Windows: Run .exe installer and test
# Linux: Install .AppImage/.deb and test

# Verify code signature
# macOS: codesign -vvv --deep --strict /Applications/Dev2lz.app
# Windows: signtool verify /pa Dev2lz.exe
```

### Rollback Strategy

- Maintain previous version artifacts in releases
- Update server can serve specific versions via channels
- Emergency rollback: update `latest.yml` to point to previous version
- Notify users via in-app messaging of critical issues

---

## Storage & State

- User settings: stored in platform-appropriate config dir as JSON files, versioned and migrated across updates.
- Recent files and favorites stored locally in JSON files with atomic write operations.
- Optional cloud sync (opt-in): store settings encrypted with user-provided passphrase.
- The editor contents should be preserved when switching between various tools.

---

## Testing Strategy

- Unit tests: Jest for business logic and tooling modules.
- Integration tests: test IPC boundaries between main and renderer.
- End-to-end: Playwright tests across macOS/Windows/Linux via GitHub Actions matrix (UI interactions, install/update flows).
- Accessibility tests: axe-core integration in e2e pipeline.

---

## Observability & Diagnostics

- Local logging (rotating logs), safe-mode toggle for capturing diagnostics and attaching when filing issues.
- Crash reporting: opt-in only; recommend using Sentry with explicit consent.

---

## Developer Experience & Extensibility

- Monorepo structure: packages for app-shell, ui, plugins, native-helpers.
- Clear developer docs: contribution guide, plugin API docs, release/process guide.
- Example plugin templates and prebuilt tool templates.

---

## Accessibility & Internationalization

- Target WCAG 2.1 AA.
- Extract UI strings to translation files (i18n JSON). Provide crowdin or similar integration for translators in pipeline.

---

## Operational Runbook (Summary)

- Start/stop app-level diagnostics.
- Reproduce-installation steps for signed installers.
- Rollback steps for bad releases.
- Security incident response for key compromise or update signing compromise.

---

## Roadmap (Suggested)

- Phase 0 (Discovery): finalize UX flows, plugin contract, and minimal tool list (2 weeks).
- Phase 1 (MVP): core tools, Monaco editor integration, basic UI, offline-first, macOS + Windows packaged builds (8–12 weeks).
- Phase 2: plugin system, Linux packaging, localization, accessibility audit, auto-update & signing (8–12 weeks).
- Phase 3: plugin marketplace, cloud sync (opt-in), enterprise features (SAML, centrally managed configs) (ongoing).

---

## Deliverables

- Updated `README.md` with build & run steps.
- `package.json` scripts for dev, build, test, and release.
- GitHub Actions workflows for CI and releases.
- Example plugin and developer docs.

---

## License

MIT
