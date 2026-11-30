# Changelog

## Unreleased

### Added
- Design system: semantic tokens (`styles/tokens.css`) and layered stylesheets
  (base, controls, shell, surfaces, overlays, features, motion).
- High contrast theme, five accent colours and a compact density, persisted by
  the runtime settings API (`theme`, `accent`, `density`).
- Titlebar theme toggle, home dashboard (stats, quick actions, recent activity)
  and redesigned project cards with an overflow menu.
- Command palette with fuzzy search and keyboard navigation; `Shift + ?`
  shortcut sheet.
- Error boundary that keeps the shell usable when one screen fails.
- Browser demo mode (`npm run demo`) backed by in-memory sample data.
- Toasts dismiss themselves after a reading-time delay.
- Timeline arrange view: tracks as lanes, a time ruler with playhead, zoom
  (buttons, `Ctrl` + wheel, fit to window), snapping to grid, clip edges,
  markers and playhead, drag to move clips between tracks, edge trimming, fade
  handles, M/S buttons and keyboard nudging.
- Timeline markers (saved in the document) with previous/next navigation, and
  DAW shortcuts: `S` split, `M` marker, `[`/`]` markers, `=`/`-` zoom,
  `Home`, `Esc`, `Ctrl/⌘ D` duplicate.
- Integrated loudness measurement (ITU-R BS.1770-4 / EBU R128) in audio
  analysis, the Media screen and the new `nexus loudness` CLI command.
- Optional loudness normalization of timeline renders to -14/-16/-19/-23 LUFS
  with a -1 dBFS peak ceiling.
- Live output level meter with peak hold during timeline playback.
- `docs/CLI.md` reference (the README already linked to it).
- Speech synthesis dialogue mode: write a "Speaker: line" script, cast a voice
  per speaker and set the pause between lines; one WAV is produced.
- Kokoro voice blending: mix a second voice into the main one (5-95 %).
- Transcription can translate any language to English and skip silence with
  voice activity detection; translated transcripts keep the source language.
- Export dialog: MP3, AAC (M4A), Ogg Vorbis, Opus, FLAC and WAV through
  FFmpeg, with delivery presets (podcast, podcast mono, video, ACX audiobook,
  EBU R128 broadcast, lossless archive) or custom bitrate, sample rate,
  channels and loudness. Batch export saves many files into one folder without
  overwriting; finished exports can also be saved from the job queue.
- `nexus export` CLI command and an OpenAPI reference (`docs/API.md`,
  `docs/api/openapi.json`) that CI keeps in sync.
- Accessibility: labelled landmarks, a consistent heading hierarchy, a
  skip-to-content link, WCAG AA contrast for secondary text and no nested
  controls in the timeline ruler. axe reports no violations on the main screens
  in dark, light and high-contrast themes.
- Documentation: user guide and FAQ in English and Polish, Polish README,
  troubleshooting by error code, AI models, platform builds, verification
  status, roadmap and a docs index. Links in all Markdown files are checked in
  CI; the README's previously missing documentation pages now exist.
- Quality gates: Playwright end-to-end and axe tests on demo mode, coverage
  floors for frontend and runtime, Prettier check, CodeQL, Dependabot, issue
  forms, a PR checklist, optional pre-commit hooks and LF line endings.
- "Shorten pauses": create a copy of a recording with long silences shortened
  (click-free cuts), from the Media screen or `nexus tighten`.

### Fixed
- The desktop proxy rejected the new "shorten pauses" route; it is now
  allowlisted together with the export routes.
- The waveform cache dropped loudness results; cache entries are now v2.
- Dialogs focus their first field instead of the close button, so typing in
  the command palette works immediately.
- Trash panel rendered twice on the Projects and Media screens.
- Frontend tests failed on Node 25+ because its experimental global
  `localStorage` shadowed jsdom's storage.
- A parametrised subtitle test exceeded the Windows path limit.

### Changed
- Waveform analysis is vectorised with NumPy; a two-minute stereo file is
  analysed in a fraction of a second instead of several seconds.
- Runtime: expected failures use `DomainError` (stable code, HTTP 409) and
  `NotFound` (404) from `nexus_runtime/errors.py`. A plain `ValueError` is now a
  defect: HTTP 500 `internal_error`, logged by exception class only. Previously
  every `ValueError` was reported as a 409 conflict.
- Inference engines are cached per (engine, model path, device) and dropped on
  model uninstall/repair and runtime shutdown. Models are no longer reloaded per job.
- Speech synthesis splits text into sentence chunks, reports progress per chunk and
  honours cancellation between chunks.
- Job queue has two lanes: model operations and media jobs. A media job still waits
  for a queued or running operation on the same model.
- Schema migrations moved to `nexus_runtime/migrations.py` as an ordered list.
- Frontend translations split into `app/i18n/{en,pl,index}.ts`, with tests that fail
  on untranslated Polish keys and mismatched placeholders.
- Workflows, audiobook and dubbing screens hidden unless built with
  `VITE_NEXUS_EXPERIMENTAL=1`.
- README: added home and settings screenshots (`docs/images/`).
- Documentation: per-feature progress reports, checkpoint reports and the original
  specifications moved to `docs/archive/`; README rewritten to separate tested from
  unverified behaviour.

### Tests
- Python 175 -> 193; frontend 86 -> 93 (counts from one local run; native Rust tests
  were not run in that environment).

## 0.1.0 (development preview)
Initial runtime, desktop shell, jobs, models, transcripts, timeline, backups, CLI.
Earlier per-checkpoint details: `docs/archive/`.
