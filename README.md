# Dev2lz - Developer Utilities

> **Rust migration (branch `rust-migration`)**: a Tauri + Rust version with a liquid-glass UI and JSON themes lives in `crates/`, `src-tauri/` and `ui/`. See [docs/rust-migration.md](docs/rust-migration.md) and [docs/themes.md](docs/themes.md). The Electron app is unchanged.

A fast, offline-first, privacy-preserving desktop app for developer utilities (converters, formatters, generators). Built with Electron.

![Dev2lz Screenshot](docs/screenshot.png)

## Features

### Converters
- **JSON ↔ YAML ↔ XML** - Convert between data formats
- **Base64** - Encode and decode Base64
- **Case Converter** - Convert between upper, lower, camel, snake, kebab cases

### Formatters
- **JSON Formatter** - Validate and beautify JSON
- **XML Formatter** - Format and beautify XML
- **SQL Formatter** - Format SQL queries
- **HTML Formatter** - Beautify HTML
- **Markdown Formatter** - Format Markdown text

### Generators
- **UUID Generator** - Generate UUIDs (v4)
- **NanoID Generator** - Generate NanoIDs
- **JWT Generator/Decoder** - Create and decode JWT tokens
- **Hash Generator** - Generate MD5, SHA1, SHA256, SHA512 hashes
- **Password Generator** - Generate secure random passwords
- **Lorem Ipsum** - Generate placeholder text

### Key Features
- 🔒 **Privacy-first** - All processing happens locally, no network calls
- 🎨 **Light & Dark themes** - Automatic theme detection with manual override
- ⚡ **Fast & Lightweight** - Native performance with small footprint
- ⌨️ **Keyboard-first** - Command palette (Cmd/Ctrl+K) and shortcuts
- 💾 **State persistence** - Editor content preserved between sessions
- ⭐ **Favorites** - Quick access to frequently used tools
- 🔄 **Auto-updates** - Seamless updates with signed releases

## Installation

### Download

Download the latest release for your platform:
- **macOS**: [Dev2lz-x.x.x.dmg](https://github.com/dev2lz/dev2lz/releases)
- **Windows**: [Dev2lz-x.x.x.exe](https://github.com/dev2lz/dev2lz/releases)
- **Linux**: [Dev2lz-x.x.x.AppImage](https://github.com/dev2lz/dev2lz/releases)

### Build from Source

```bash
# Clone the repository
git clone https://github.com/dev2lz/dev2lz.git
cd dev2lz

# Install dependencies
npm install

# Run in development mode
npm run dev

# Build for production
npm run build
```

## Development

### Prerequisites
- Node.js 18+ (LTS recommended)
- npm or yarn

### Setup

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build HTML templates (for production)
npm run build:html

# Run tests
npm test

# Run E2E tests
npm run test:e2e

# Lint code
npm run lint
```

### Project Structure

```
dev2lz/
├── src/
│   ├── main/                 # Electron main process
│   │   ├── main.js          # Main entry point
│   │   ├── preload.js       # Preload script (IPC bridge)
│   │   └── storage-manager.js # SQLite storage
│   └── renderer/            # Renderer process (UI)
│       ├── views/           # HTML templates
│       ├── styles/          # CSS files
│       ├── app-state.js     # Application state
│       └── renderer.js      # Main renderer logic
├── plugins/                 # Plugin implementations
│   ├── converters.js       # Converter tools
│   ├── formatters.js       # Formatter tools
│   └── generators.js       # Generator tools
├── plugin-manager.js       # Plugin registry
├── tests/                  # Test files
│   ├── unit/              # Unit tests
│   └── e2e/               # E2E tests
├── build/                 # Build resources
└── .github/              # CI/CD workflows
```

### Adding New Tools

Tools are defined as plugins. Here's an example:

```javascript
// plugins/my-tools.js
const myTool = {
  id: "my-tool",
  name: "My Tool",
  category: "converter", // or "formatter", "generator"
  description: "What this tool does",
  inputs: [
    { name: "input", type: "string" }
  ],
  outputs: [
    { name: "output", type: "string" }
  ],
  run: async (input) => {
    // Your tool logic here
    return { output: processInput(input.input) };
  }
};

module.exports = { myTool };
```

Then register it in `plugin-manager.js`:

```javascript
const myTools = require("./plugins/my-tools.js");

registerBuiltInPlugins() {
  Object.values(myTools).forEach((tool) => {
    this.registerTool(tool);
  });
}
```

## Building & Distribution

### Platform-specific Builds

```bash
# macOS
npm run build:mac

# Windows
npm run build:win

# Linux
npm run build:linux
```

### Code Signing

#### macOS
Set up environment variables:
```bash
export CSC_LINK=/path/to/certificate.p12
export CSC_KEY_PASSWORD=your_password
export APPLE_ID=your_apple_id
export APPLE_ID_PASSWORD=app_specific_password
```

#### Windows
Configure in electron-builder or set environment variables:
```bash
export WIN_CSC_LINK=/path/to/certificate.pfx
export WIN_CSC_KEY_PASSWORD=your_password
```

### Release Process

1. Update version in `package.json`
2. Update `CHANGELOG.md`
3. Create and push a git tag:
   ```bash
   git tag v1.0.0
   git push origin v1.0.0
   ```
4. GitHub Actions will automatically build and publish the release

## Testing

```bash
# Run unit tests
npm test

# Run tests in watch mode
npm run test:watch

# Run E2E tests
npm run test:e2e

# Generate coverage report
npm test -- --coverage
```

## Contributing

Contributions are welcome! Please read our [Contributing Guide](CONTRIBUTING.md) for details.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## Architecture

- **Main Process**: Minimal logic, handles app lifecycle, IPC, and storage
- **Renderer Process**: UI logic, state management, tool execution
- **Preload Script**: Secure IPC bridge between main and renderer
- **Plugin System**: Modular architecture for tools
- **Storage**: SQLite database for settings, favorites, and editor state
- **Auto-update**: electron-updater with GitHub Releases

## Security

- No telemetry or analytics by default
- All processing happens locally
- No external network calls (except for updates)
- Context isolation and sandboxing enabled
- Code signed releases for macOS and Windows

## Keyboard Shortcuts

- **Cmd/Ctrl+K** - Open command palette
- **Escape** - Close command palette
- **Cmd/Ctrl+,** - Open settings (planned)
- **Cmd/Ctrl+R** - Run current tool

## Tech Stack

- **Electron** - Cross-platform desktop framework
- **HTML** - Template markup
- **JSON Storage** - Lightweight file-based storage for settings and state
- **Monaco Editor** - Code editor (planned)
- **electron-updater** - Auto-update functionality
- **Jest** - Unit testing
- **Playwright** - E2E testing

## Roadmap

- [x] Core plugin system
- [x] Basic UI with sidebar and command palette
- [x] Theme system (light/dark)
- [x] State persistence
- [x] Favorites
- [ ] Monaco Editor integration
- [ ] Multi-tab editor
- [ ] Plugin marketplace
- [ ] Cloud sync (opt-in)
- [ ] Localization
- [ ] WCAG 2.1 AA compliance

## License

MIT License - see [LICENSE](LICENSE) file for details

## Acknowledgments

- Built with [Electron](https://www.electronjs.org/)
- Icons from system emojis (temporary)
- Inspired by DevToys and other developer utility apps

## Support

- 📖 [Documentation](https://github.com/dev2lz/dev2lz/wiki)
- 🐛 [Issue Tracker](https://github.com/dev2lz/dev2lz/issues)
- 💬 [Discussions](https://github.com/dev2lz/dev2lz/discussions)

---

Made with ❤️ for developers
