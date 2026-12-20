# Dev2lz roadmap

Planning document only. Nothing below is implemented yet. Every phase keeps the app's rules: offline by default, no telemetry, no network calls except the opt-in update check.

Current release: **1.1.1** (Rust/Tauri). Status legend: ☐ not started.

---

## Phase 0: Foundations (fix before adding features)

Goal: a release anyone can install and update.

| # | Item | Notes |
|---|------|-------|
| 0.1 | ☐ **Update delivery** | Releases are in a private repo, so the updater gets a 404. Decide: make the repo public, or publish release assets to a separate public repo (workflow token + new updater endpoint). Installs of 1.1.0 only recover under the public-repo option. |
| 0.2 | ☐ **macOS signing and notarization** | Apple Developer ID certificate; add `APPLE_CERTIFICATE`, `APPLE_CERTIFICATE_PASSWORD`, `APPLE_SIGNING_IDENTITY`, `APPLE_ID`, `APPLE_PASSWORD`, `APPLE_TEAM_ID` secrets. Removes the "damaged" dialog. |
| 0.3 | ☐ **Windows code signing** | Certificate or Azure Trusted Signing. Removes SmartScreen warnings. |
| 0.4 | ☐ **Parity sign-off** | Walk the Electron feature list, and verify on Windows and Linux, dark theme, tray reopen, collapsed sidebar. |
| 0.5 | ☐ **Known deviations review** | Regex flavour, sqlformat differences, no SHA-3, Expand overlay instead of diagram pop-out, stale `docs/screenshot.png`. |
| 0.6 | ☐ **Release hygiene** | Release notes from `docs/release-notes/<tag>.md`; add a pre-release checklist; keep the signing key and password backed up. |

**Exit criteria:** a fresh download installs without warnings on all three systems, and an installed app updates itself from Settings → Updates.

---

## Phase 1: Speed and workflow

Goal: get to the right tool and chain results faster.

| # | Item | Notes |
|---|------|-------|
| 1.1 | ☐ **Command palette (⌘K / Ctrl+K)** | Fuzzy search over all tools; recent and favourite tools; keyboard-only navigation. |
| 1.2 | ☐ **Tool chaining and recipes** | Send a tool's output into another tool; save a chain as a named recipe (e.g. Base64 decode → JSON format → JSON to YAML). Recipes stored as JSON in the user data folder. |
| 1.3 | ☐ **History and pinned inputs** | Per-tool history, pin an input, diff between the last two runs. Stored locally, with a clear-all control. |
| 1.4 | ☐ **Drag and drop files** | Drop a file on the window to open it in the matching tool; batch convert a folder. |
| 1.5 | ☐ **Clipboard assist (opt-in)** | Detect JWT, JSON, epoch, UUID on the clipboard and suggest a tool. Local only, off by default. |
| 1.6 | ☐ **Global hotkey and tray quick-convert** | Hotkey opens a small window from anywhere; builds on the existing tray. |

**Exit criteria:** common multi-step tasks take one chain instead of copy-paste between tools.

---

## Phase 2: New tools, part 1 (developer staples)

| # | Tool | Notes |
|---|------|-------|
| 2.1 | ☐ JWT decoder (and optional verifier) | Header/payload view, expiry highlighting; verification with a pasted key. |
| 2.2 | ☐ Timestamp and timezone converter | Epoch s/ms, ISO 8601, relative time, multiple zones. |
| 2.3 | ☐ Regex tester | Match highlighting and groups. Flavour is Rust `regex`; call that out in the UI. |
| 2.4 | ☐ Cron explainer | Plain-English description and next run times. |
| 2.5 | ☐ URL parser and builder | Components, query params table. |
| 2.6 | ☐ cURL to code | Generate fetch, Python requests, Rust reqwest snippets. Generate only, never send. |
| 2.7 | ☐ JSON Schema validator | Validate JSON against a pasted schema, with readable errors. |
| 2.8 | ☐ JSONPath / jq-style query | Query a JSON document with live results. |

**Exit criteria:** each tool has unit tests in `dev2lz-core` and appears in the palette.

---

## Phase 3: New tools, part 2 (documents and data)

| # | Tool | Notes |
|---|------|-------|
| 3.1 | ☐ Markdown to HTML | Reuses the sanitised renderer. |
| 3.2 | ☐ Markdown to Confluence and Slack | Sits beside Markdown to Jira. |
| 3.3 | ☐ Jira to Markdown | Reverse of the existing converter; round-trip tests. |
| 3.4 | ☐ CSV ↔ JSON | Header handling, delimiter option. |
| 3.5 | ☐ TOML ↔ JSON | |
| 3.6 | ☐ SQL to JSON | Rows from INSERT statements. |
| 3.7 | ☐ JSON to types | TypeScript interfaces and Rust structs. |
| 3.8 | ☐ Diff viewer | Side-by-side text and JSON diff. |

---

## Phase 4: New tools, part 3 (security and media)

| # | Tool | Notes |
|---|------|-------|
| 4.1 | ☐ HMAC generator | Common digests. |
| 4.2 | ☐ bcrypt and argon2 hash/verify | Cost parameters exposed. |
| 4.3 | ☐ SHA-3 hashes | Closes a known parity gap. |
| 4.4 | ☐ QR code generate and read | Local only. |
| 4.5 | ☐ Image to Base64 and back | Preview, size info. |
| 4.6 | ☐ Colour converter and contrast checker | HEX/RGB/HSL/OKLCH, WCAG ratio. |

---

## Phase 5: Extensibility and themes

| # | Item | Notes |
|---|------|-------|
| 5.1 | ☐ **Plugin system** | Restores what the Electron runtime JS plugins offered. Option A: sandboxed WASM plugins (no network, no filesystem unless granted). Option B: JSON recipe tools. Needs a short design doc before building. |
| 5.2 | ☐ **Theme editor** | Live preview, edit colour/blur/radius/opacity/fonts/spacing, export and import theme JSON, validated against the schema. |
| 5.3 | ☐ **Auto light/dark** | Follow the OS appearance. |
| 5.4 | ☐ **Settings export/import** | One file with settings, themes and recipes. No cloud. |

---

## Phase 6: Reach and polish

| # | Item | Notes |
|---|------|-------|
| 6.1 | ☐ **CLI** | `dev2lz run <tool> < input`, built on the existing `dev2lz-core` crate. |
| 6.2 | ☐ **Packaging** | Homebrew cask, winget, Flatpak. |
| 6.3 | ☐ **Accessibility** | Keyboard navigation audit, screen-reader labels, reduced-motion and reduced-transparency support. |
| 6.4 | ☐ **Localisation** | String extraction and first extra languages. |
| 6.5 | ☐ **Docs** | Refresh screenshots; per-tool help; changelog. |

---

## Cross-cutting rules for every phase

- Branch per phase, small commits, `cargo test --workspace`, `cargo clippy -- -D warnings` and `cargo fmt` before each push.
- Each new tool: core function with tests, registry entry, UI check on screen, line in the release notes.
- No telemetry and no new network use. Anything that needs the network must be opt-in and described in Settings and the README.
- CI must pass on macOS, Windows and Linux before a release is tagged.

## Open decisions

1. Public repo or separate public releases repo (blocks 0.1).
2. Apple Developer and Windows signing budget (blocks 0.2 and 0.3).
3. WASM plugins vs JSON recipes (blocks 5.1).
4. Which phase to start after Phase 0.
