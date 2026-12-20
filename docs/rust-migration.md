# Migrating Dev2lz from Electron to Rust

Branch: `rust-migration`. The Electron code (`src/`, `plugins/`) is **kept** until parity is verified by a human.

## Architecture

- `crates/dev2lz-core` – UI-agnostic library: every tool, the theme engine and the state store. No network dependencies.
- `src-tauri` – thin Tauri 2 shell: IPC commands, native window translucency, file dialogs.
- `ui/` – plain HTML/CSS/JS (no bundler, no framework) that renders the glass UI from the tool metadata the core exposes.

## Framework choice

| Option | Pros | Cons |
|---|---|---|
| **Tauri 2 (chosen)** | Small binaries, system webview, `backdrop-filter` gives real blur and soft highlights cheaply, keeps Mermaid and Markdown preview working, mature cross-platform bundling | Needs WebKitGTK on Linux; UI is still web tech |
| egui / eframe | Pure Rust, one toolchain | No real backdrop blur; text editing and Markdown/Mermaid preview are weak; glass look would be faked |
| iced | Pure Rust, nice architecture | Same blur limits; smaller widget set |
| Slint | Good styling, small | Blur and rich text still limited; licensing to check |

Recommendation: Tauri. The liquid-glass design depends on blur and layered translucency, which the webview provides natively, while all logic is Rust.

## Plugin approach

Electron loaded JS plugins at runtime. In Rust, tools are compiled into `dev2lz-core` through a registry (`tools::registry()`), each declaring id, category, parameters and a pure `fn(&Input) -> Result<Output, String>`. Adding a tool is one registry entry plus tests. Runtime-loaded third-party code is **not** ported (it would need a sandbox such as WASM); this is the main deliberate deviation.

## Feature parity

All 13 categories from the Electron app are implemented in the core: formatters (JSON, YAML, XML, SQL, HTML, Markdown), file conversion (JSON/YAML/XML), generators (UUID, NanoID, JWT, password, lorem), case, whitespace, encoding/decoding, character transformations, cleanup, search/replace, numeric text, escaping, hashing (MD5, SHA-1/256/512, HMAC) and Mermaid diagrams. 33 core tests cover them.

Known deviations (please review): CodeMirror 6 (bundled offline, ~0.6 MB) replaces Monaco: highlighting, line numbers, folding and search, but no IntelliSense; regex uses Rust's `regex` flavour (no look-around/backreferences); SQL formatting uses `sqlformat`, so output can differ in detail; SHA-3 not included; the diagram pop-out window is replaced by an Expand overlay; auto-update is not ported.

## Offline and privacy

No network crates in the dependency tree, a strict CSP (`connect-src` only for Tauri IPC) and a capability file granting `core:default` only. User data lives in one `state.json` in the app data directory.

## Cross-platform

- macOS: native vibrancy (HudWindow). Verified locally.
- Windows: Mica, falling back to Acrylic. **Not tested here**; CI builds it.
- Linux: no OS blur; the CSS glass applies, with an opaque fallback where `backdrop-filter` is missing. **Not tested here**; CI builds it.

CI: `.github/workflows/rust.yml` runs fmt, clippy (`-D warnings`), tests and a debug bundle on macOS, Windows and Ubuntu.

## Build

```sh
cargo test --workspace
cargo install tauri-cli --version "^2" --locked
cargo tauri dev        # run
cargo tauri build      # bundle
```
Note: plain `cargo build` produces a binary that expects a dev server; use `--features tauri/custom-protocol` or `cargo tauri build`.
