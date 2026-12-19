# Dev2lz - Developer Utilities

A fast, offline-first, privacy-preserving desktop app for developer utilities (converters, formatters, generators) on macOS, Windows and Linux.

The app is being migrated from Electron to **Rust + Tauri 2** (branch `rust-migration`), with a liquid-glass UI and JSON themes. The Electron app is still in the repo (`src/`, `plugins/`) until parity is confirmed. See [docs/rust-migration.md](docs/rust-migration.md) and [docs/themes.md](docs/themes.md).

![Dev2lz Screenshot](docs/screenshot.png)

## Tools

| Category | Tools |
|---|---|
| Formatters | JSON (indent 0 = minify), YAML, XML, SQL, HTML, Markdown (with preview), Mermaid diagrams (with preview) |
| File conversion | JSON ↔ YAML, JSON ↔ XML |
| Generators | UUID v4, NanoID, JWT encode (HS256) / decode, passwords, Lorem Ipsum |
| Hashing | MD5, SHA-1, SHA-256, SHA-512, HMAC |
| Encoding & decoding | Base64, URL, HTML entities, Unicode escapes, ASCII ↔ code points |
| Case, whitespace, cleanup | Case conversion (12 styles), whitespace tools, character transformations, cleanup, search/replace, text ↔ numbers, escaping |

## Features

- 🔒 **Privacy-first**: all processing is local. No network calls, a strict CSP and a minimal capability set.
- 🪟 **Liquid-glass UI**: translucent layered surfaces, blur, soft highlights, rounded shapes, smooth motion. Native vibrancy on macOS (Mica/Acrylic on Windows), CSS glass fallback on Linux.
- 🎨 **JSON themes**: built-in Glass Light and Glass Dark, a System option, and user themes loaded at runtime. See [docs/themes.md](docs/themes.md).
- ⌨️ **Keyboard-first**: Cmd/Ctrl+K palette, Cmd/Ctrl+Enter run, Cmd/Ctrl+O open, Cmd/Ctrl+S save, Esc close.
- 💾 **State persistence**: inputs, options and last tool are kept between sessions.
- ⭐ **Favourites and recents**.

## Build and run (Rust)

Prerequisites: Rust (stable; 1.92+), and on Linux `libwebkit2gtk-4.1-dev`, `libgtk-3-dev`, `librsvg2-dev`, `libxdo-dev`.

```bash
cargo test --workspace                       # core tests
cargo install tauri-cli --version "^2" --locked
cargo tauri dev                              # run
cargo tauri build                            # bundle (dmg / msi / AppImage / deb)
```

A plain `cargo build` binary expects a dev server; add `--features tauri/custom-protocol` to embed the UI.

### Layout

```
crates/dev2lz-core/   # all tools, theme engine, state store (no network code)
src-tauri/            # Tauri shell: commands, window effects, dialogs
ui/                   # HTML/CSS/JS glass UI (no bundler)
docs/                 # migration plan, theme guide
.github/workflows/    # rust.yml (macOS/Windows/Linux CI), ci.yml + release.yml (Electron)
```

### Adding a tool

Add an entry to the registry in `crates/dev2lz-core/src/tools/` (id, name, category, params and a `fn(&Input) -> Result<Output, String>`), with tests. The UI builds its controls from the tool's metadata.

## Themes

Themes are JSON files validated against `theme.schema.json`. Open Appearance → *Open themes folder*, copy `example-sunset.json.disabled` to `something.json`, edit it and press *Reload themes*. Invalid files are listed with their errors. Details in [docs/themes.md](docs/themes.md).

## Status

- Verified on macOS: fmt, clippy (`-D warnings`), 33 core tests, app launches and runs tools.
- Windows and Linux: CI config only, not yet run.
- Differences from Electron: no Monaco editor, Rust regex flavour (no look-around), `sqlformat` output may differ in detail, no SHA-3, no runtime-loaded JS plugins, diagram pop-out replaced by an Expand overlay, auto-update not ported.

## Legacy Electron app

Still present for parity checking.

```bash
npm install
npm run dev      # development
npm test         # unit tests
npm run build    # production build (build:mac / build:win / build:linux)
```

Structure: `src/main` (main process, preload, storage), `src/renderer` (UI), `plugins/` (tool plugins), `plugin-manager.js`, `tests/`. Releases are built by GitHub Actions on version tags.

## Security

- No telemetry or analytics.
- No network calls in the Rust app.
- Webview limited to `core:default` permissions, with a strict CSP.

## Contributing

1. Fork and create a feature branch.
2. Run `cargo fmt --all`, `cargo clippy --workspace --all-targets -- -D warnings` and `cargo test --workspace`.
3. Open a Pull Request. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT License - see [LICENSE](LICENSE).
