# Roadmap

What is done lives in [CHANGELOG.md](../CHANGELOG.md). This page lists what is
planned, roughly in order. Items move when they are released, not when work
starts. Suggestions are welcome as GitHub issues.

## Next

- **Signed release builds** for Windows and macOS (see
  [Platform builds](PLATFORM_BUILDS.md)), so installs no longer show
  security warnings.
- **Audiobook and dubbing workspaces out of preview.** The engines and tests
  exist; they need end-to-end acceptance on packaged builds before the
  sidebar shows them by default (`VITE_NEXUS_EXPERIMENTAL=1` today).
- **Fresh screenshots and a short demo GIF** in the README. Demo mode makes
  them reproducible at 1440×900, for example
  `/?theme=dark&page=home`, `/?theme=light&accent=violet&page=timeline&project=p-podcast`,
  `/?page=tts&project=p-podcast` (Dialogue tab) and
  `/?page=media&project=p-podcast` (Export as…).
- **Waveforms inside timeline clips**, using the cached analysis peaks.

## Later

- **Speaker diarisation** ("who spoke when") for transcripts, with a local
  model added to the catalog.
- **Larger Whisper models** (base, small, medium) with a size and speed
  comparison in the Models screen.
- **Filler-word removal** ("um", "uh", "yyy", "eee") using word timestamps,
  building on *Shorten pauses*.
- **Clip-level effects:** EQ, compressor and noise gate, rendered offline in
  the mixer.
- **Subtitle burn-in preview** on the timeline, and SRT/VTT export of the
  rendered mix.
- **Project templates** that include track layouts and export presets.

## Exploring

- A plugin API for third-party engines on top of the existing
  `EngineAdapter` protocol.
- Isolating heavy inference in a per-job process, so cancellation is immediate.
- More interface languages (contributions to `apps/desktop/src/app/i18n`).

## Not planned

- Cloud processing, accounts or telemetry. NEXUS stays local-first.
