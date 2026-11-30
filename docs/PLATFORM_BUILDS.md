# Platform builds

NEXUS ships as a Tauri 2 app with the Python runtime packaged as a single
PyInstaller executable (a Tauri *sidecar*). Each platform is built natively on
its own OS; there is no cross-compilation.

## What CI builds

[`.github/workflows/native-bundles.yml`](../.github/workflows/native-bundles.yml)
runs on version tags (`v*`), on manual dispatch, and on pull requests that touch
native code. For each target it:

1. installs the runtime with the AI extras and PyInstaller,
2. runs the Python and frontend test suites,
3. packages the runtime (`scripts/package_runtime.py`) and verifies the
   executable starts and answers a health check
   (`scripts/verify_packaged_runtime.py`),
4. builds the installers with `npm run tauri build`,
5. collects the artifacts (`scripts/collect_native_artifacts.py`).

A final job assembles all platforms into one `nexus-complete-all-platforms`
artifact (`scripts/assemble_distribution.py`).

| Target | Runner | Bundles |
| --- | --- | --- |
| `x86_64-pc-windows-msvc` | windows-2022 | NSIS `.exe`, `.msi` |
| `x86_64-apple-darwin` | macos-15-intel | `.dmg` |
| `aarch64-apple-darwin` | macos-15 | `.dmg` |
| `x86_64-unknown-linux-gnu` | ubuntu-22.04 | `.deb`, `.AppImage` |

## Building locally

Prerequisites per OS are listed in the README. Then:

```sh
python -m pip install -e "./runtime[ai]" pyinstaller
python scripts/package_runtime.py          # verified sidecar in build/runtime/dist
cd apps/desktop
npm ci
npm run tauri build                         # bundles in src-tauri/target/release/bundle
```

- `python scripts/package_runtime.py --core-only` builds a diagnostic runtime
  without the AI engines. It is useful for testing the shell, but it is **not**
  a release build.
- The repository path must not contain spaces or parentheses (some native build
  tools still break on them).
- Linux needs `patchelf` in addition to the WebKitGTK packages for AppImage.

## Versioning

`runtime/pyproject.toml` holds the single version number.
`python scripts/sync_version.py` writes it to `package.json`, `Cargo.toml` and
`tauri.conf.json`; CI runs it with `--check`.

## Before publishing a release

The CI artifacts are release *candidates*. A public release still needs:

- code signing (Windows Authenticode, Apple Developer ID and notarisation);
- a manual smoke test on each platform: install, first run, model download,
  record, synthesise, transcribe, render and export;
- a license review of the bundled runtime dependencies and model terms;
- release notes from `CHANGELOG.md`.

Unsigned macOS builds need `xattr -cr /Applications/NEXUS.app` on first launch,
and Windows SmartScreen shows a warning for unsigned installers.
