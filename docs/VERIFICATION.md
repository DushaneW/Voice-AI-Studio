# Verification status

This page separates what automated checks prove from what still needs a human
on real hardware. Update it when a release candidate is tested.

## Automated on every pull request

| Area | Check | Where |
| --- | --- | --- |
| Runtime | ~250 pytest tests, coverage floor 83 % | `verify.yml` → core |
| Runtime style | `ruff check`, `ruff format --check` | core |
| API reference | `scripts/export_openapi.py --check` | core |
| Frontend | ~150 Vitest unit/component tests, coverage floors | core |
| Frontend style | Prettier, ESLint, TypeScript, production build | core |
| End-to-end | Playwright on demo mode: navigation, theme, palette, timeline, export, dialogue | e2e |
| Accessibility | axe on 7 screens × dark, light and high-contrast themes | e2e |
| Supervisor | `cargo fmt`, `clippy -D warnings`, unit tests incl. the route allowlist | core |
| Packaged runtime | PyInstaller core build starts, authenticates and imports a WAV on Linux, Windows and macOS | packaged-core |
| Desktop crate | `cargo check` on Linux | native-linux-check |
| Security | CodeQL (TypeScript, Python) weekly and on PRs | codeql.yml |

Audio processing is tested with real signals: loudness against the BS.1770
reference tone (±0.1 LU), normalisation targets, pause shortening on synthetic
speech/silence, and encoding of every export format with the real FFmpeg binary
(skipped only where FFmpeg is absent).

## Not covered by CI

- **Real model inference.** CI never downloads model weights; Kokoro and
  Whisper are exercised through fake engines. Synthesis quality, voice blending
  with the installed kokoro-onnx build and Whisper translation need a manual run
  with installed models.
- **Native dialogs and installers.** Save/open dialogs, folder pickers, the
  microphone permission prompt and installed bundles are only checked manually.
- **Audio devices.** Recording and timeline playback run against mocked Web
  Audio objects in tests.
- **CUDA.** GPU transcription is exposed when CTranslate2 reports a device but
  is not certified on specific drivers.

## Manual release checklist

On each platform's installer:

1. Install, start, and confirm the status bar shows the runtime as healthy.
2. Install both models; pause and resume one download.
3. Record a take, import an MP3, analyse both (peak, RMS, LUFS).
4. Synthesise single-voice, blended and dialogue speech.
5. Transcribe with automatic language, then with *translate to English*.
6. Arrange a timeline with markers, render with -16 LUFS, play it back.
7. *Shorten pauses* on a recording; export with each preset; batch-save to a
   folder that already contains a file of the same name.
8. Back up and restore a project; quit with unsaved edits and confirm recovery.
9. Switch themes and language; navigate with the keyboard only.
