# NEXUS architecture

The master specification describes the product target. This source implements
local projects, managed PCM WAV assets, analysis, speech synthesis, transcription,
transcript editing, basic mixing, audiobook/dubbing composition and backups.

## Process and trust boundaries

React/TypeScript uses a typed service adapter and restricted Tauri commands.
Native dialogs select import/export paths. Rust owns the Python child, supplies
a random 256-bit secret through stdin, validates a bounded port/version handshake
and proxies allowlisted routes. The token never enters frontend state. Python
binds only IPv4 loopback and rejects browser Origin headers.

The Python entry point takes an OS-level workspace lock before schema migration
or interrupted-job recovery. Windows byte locks and POSIX flock release on process
exit; the lock file remains to preserve its identity. The CLI uses the same lock.
Rust requests graceful shutdown, then kills/waits if the child exceeds its deadline.

## Storage and execution

SQLite WAL holds projects, media metadata, jobs/options, settings, transcripts,
model state and editor documents. Short transactions and revision checks protect
edited transcripts/documents. The worker claims queued tasks in one atomic UPDATE;
a competing worker or cancellation cannot claim the same task twice.

Managed assets use UUID filenames and SHA-256. A temporary copy is validated
before registration. Project archives capture metadata in one SQLite read transaction and verify every WAV while writing it. They contain a JSON manifest plus validated WAVs;
restoration uses new IDs and remaps timeline and dubbing references. The restore
path never extracts ZIP member paths directly into the filesystem.

The model manager downloads only catalogued, pinned files and validates size/hash
before install. Partial downloads resume; complete valid partials are promoted
without a new HTTP request. Kokoro ONNX uses an explicit CPU provider. Whisper
loads local CTranslate2 weights; CUDA support is exposed but not certified here.
Telemetry opt-out is applied before optional imports.

The durable single-worker queue handles analysis, TTS, ASR, montage, audiobook and
dubbing tasks. Cancellation is cooperative, so a native inference call may finish
before cancellation is observed. Generated assets/transcripts registered by a failed or cancelled worker are rolled back. Bounded redacted JSONL events record job ID, kind and exception class. Heavy inference is not yet isolated in a separate
per-job process. Interrupted jobs remain visible and can be retried explicitly.

## Editors and automation

Timeline clips reference immutable audio with offsets, trim ranges, gain and fades.
The mixer streams PCM16 blocks (24, 44.1 or 48 kHz, mono or stereo) with
windowed-sinc resampling instead of allocating the entire output. Tracks add
volume, balance, mute and solo; markers and an optional loudness target are
stored in the same document.
Timeline edit history retains at most 100 snapshots and resets when a project loads.
Saved documents use optimistic revisions and shared domain validation. Timeline saves before rendering. Dirty editors guard navigation and normal window closing; automatic crash-recovery drafts are still pending. Transcript edits preserve word timings only for unchanged segments and mark changed alignment invalid.

Audiobooks synthesize chapters and assemble a WAV with chapter metadata. Dubbing
synthesizes edited transcript segments at their source offsets and reports overruns;
it does not automatically translate or time-stretch speech.

The offline CLI shares Core, audio analysis and backup operations. It refuses an
occupied workspace and returns JSON with defined exit codes. Desktop polling waits
for each scheduled refresh to finish, and ignores superseded results.

## Audio processing

`loudness.py` measures integrated loudness per ITU-R BS.1770-4 (K-weighting,
400 ms blocks, absolute and relative gating) block by block and normalises to a
target with a sample-peak ceiling. Analysis, timeline renders and exports use
it. `silence.py` shortens long pauses in two streaming passes with short
cross-fades at each cut. `encode.py` turns a private PCM copy into MP3, AAC,
Ogg, Opus, FLAC or WAV through FFmpeg (no shell, local file protocols only).
Encoded files are written to `<workspace>/exports/`, handed to the desktop app
through the dedicated `save_export` commands (not the generic proxy), deleted
after saving and swept at startup.

Speech synthesis accepts plain text or a dialogue script; each line can use its
own Kokoro voice or a blend of two voices' style vectors. Transcription can
translate to English and use voice activity detection.

## Frontend

The UI is built from semantic design tokens (`styles/tokens.css`) with dark,
light and high-contrast themes, accent palettes and a density setting applied
as attributes on `<html>`. Styles are layered (base, controls, shell, surfaces,
overlays, features, motion). An error boundary keeps the shell usable when one
screen fails. A browser-only demo mode (`VITE_NEXUS_DEMO=1`) swaps the runtime
adapter for in-memory sample data; it is excluded from release bundles and is
what the Playwright and axe end-to-end tests run against.

## Release boundary

What is and is not verified is recorded in [docs/VERIFICATION.md](docs/VERIFICATION.md).
A native release still needs platform dependency builds, packaged-engine checks,
native dialog acceptance, license review and signing. The editable Figma home is
a design artifact, not evidence that installers were tested.
