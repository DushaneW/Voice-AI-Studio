# NEXUS user guide

[Polski](pl/PRZEWODNIK.md) · [FAQ](FAQ.md) · [Troubleshooting](TROUBLESHOOTING.md)

NEXUS keeps everything on your computer: projects, recordings, models and
generated audio never leave it, and there is no telemetry. This guide walks
through a typical session from an empty workspace to a delivered file.

## 1. First start

1. Open **Models** and install **Whisper Tiny** (transcription, about 78 MB)
   and **Kokoro v1.0** (speech synthesis, about 120 MB). Downloads are pinned to
   a revision and verified by size and SHA-256; you can pause and resume them.
   Turn off **Settings → Allow model downloads** at any time to keep NEXUS fully
   offline.
2. Optional: install **FFmpeg** to import MP3, M4A, FLAC, OGG and AAC files and
   to export anything other than WAV (see the README for one-line installs).
3. Choose a look in **Settings → Appearance**: dark, light, high contrast or
   follow the system, one of five accent colours and comfortable or compact
   density. The moon/sun button in the titlebar switches themes quickly.

## 2. Projects

The **Home** dashboard shows how many projects and how much audio you have,
active jobs, free disk space, quick actions and recent activity.

- **New project** (`Ctrl/⌘ N`) — start empty or from a template (podcast,
  multitrack audio, audiobook).
- Project cards show duration, number of files and when you last worked on it.
  The **⋯** menu renames, duplicates, validates, plans repairs, edits metadata or
  moves the project to the trash. The star marks favourites.
- **Back up active project** writes a checksummed `.nexus` archive; **Restore project**
  imports it as a new project.
- Deleted projects and files go to the **Trash** first and can be restored.

## 3. Media and recording

Open a project and go to **Media**.

- **Import audio** copies a file into the project. NEXUS converts compressed
  formats to WAV (needs FFmpeg) and stores a SHA-256 checksum.
- **Microphone recording** records takes with optional pre-roll and countdown.
  Unsaved takes survive a crash and are offered for recovery.
- Select a file to see its waveform. **Analyze audio** measures peak, RMS and
  **integrated loudness (LUFS)**.
- **Shorten pauses** creates a copy with long silences shortened. Set what
  counts as silence, from which length pauses are shortened and how much pause
  to keep. Cuts are cross-faded, and the original is never changed.
- **Export WAV** saves the original file. **Export as…** opens the export
  dialog (section 7).

## 4. Speech synthesis

**Speech synthesis** turns text into speech with Kokoro.

- **Single voice:** type up to 5,000 characters, pick a voice and speed.
  **Blend with** mixes a second voice into the first (5–95 %) for a new timbre.
- **Dialogue:** write a script with one line per speaker:

  ```text
  Anna: Welcome to the show!
  Ben: Thanks for having me.
  # Lines starting with # are ignored; lines without "Name:" continue the
  # previous speaker.
  ```

  NEXUS lists the speakers, gives each a different voice (change them in the
  **Cast**) and inserts the pause you choose between lines. The result is one
  WAV file named after the first line.

Generated audio appears in **Media** when the job finishes.

## 5. Transcription

**Transcription** runs Whisper on a selected file.

- Leave the language empty to detect it automatically, or enter a code such as
  `en` or `pl`.
- **Translate to English** writes an English transcript of speech in any
  language; the transcript remembers the spoken language.
- **Skip silence** uses voice activity detection to skip long pauses and to
  reduce invented text in silent passages.
- The transcript editor supports search, speaker labels, splitting and
  retiming segments, undo/redo, revision history and import of SRT/VTT.
  Export as TXT, SRT, VTT or JSON.

## 6. Timeline (multitrack)

**Timeline** arranges clips from the project's files on up to 32 tracks.

| Action | How |
| --- | --- |
| Add a clip | Choose a file, then **Add clip** |
| Move a clip | Drag it; drag up or down to change track |
| Trim | Drag the left or right edge |
| Fade in/out | Drag the round handles at the top corners |
| Nudge | Select a clip, `←`/`→` (with `Shift` for larger steps) |
| Zoom | `=` / `-`, `Ctrl` + mouse wheel, or **Fit to window** |
| Snap | **Snap** toggles snapping to the grid, clip edges, markers and the playhead |
| Markers | `M` adds one at the playhead, `[` / `]` jump between them |
| Split / duplicate | `S` / `Ctrl/⌘ D` |
| Copy, cut, paste | `Ctrl/⌘ C`, `X`, `V` |
| Undo / redo | `Ctrl/⌘ Z` / `Ctrl/⌘ Shift Z` |

Each track has **M** (mute) and **S** (solo) buttons plus volume and stereo
balance in the track list. Exact values for each clip (offset, trim, gain,
fades) can be typed in the clip list below the arrangement.

**Play timeline** previews the mix with a live output meter (peak hold, red
when clipping). **Render audio** writes the mix to a new WAV in Media. Choose
**Loudness normalization** (−14, −16, −19 or −23 LUFS) to deliver at a target
loudness; peaks are kept at or below −1 dBFS.

## 7. Export and delivery

**Export as…** (Media) encodes one or many files.

| Preset | Output |
| --- | --- |
| Podcast | MP3 128 kbps, 44.1 kHz, −16 LUFS |
| Podcast (mono) | MP3 96 kbps mono, 44.1 kHz, −19 LUFS |
| Video / YouTube | AAC (M4A) 192 kbps stereo, 48 kHz, −14 LUFS |
| Audiobook (ACX) | MP3 192 kbps CBR mono, 44.1 kHz, −19 LUFS, peaks ≤ −3 dBFS |
| Broadcast (EBU R128) | WAV 48 kHz, −23 LUFS |
| Lossless archive | FLAC, unchanged level |

**Custom settings** lets you pick the format (MP3, M4A, Ogg, Opus, FLAC, WAV),
bitrate, sample rate, channels and loudness. With several files selected,
**Save all to folder…** writes them into one folder and never overwrites
existing files. Finished exports can also be saved later from **Jobs**.

## 8. Jobs

Long tasks run in the background queue. **Jobs** shows progress, lets you
cancel or retry, and links results to the media they created. Model downloads
run in their own lane, so they do not block audio work.

## 9. Keyboard

| Shortcut | Action |
| --- | --- |
| `Ctrl/⌘ K` | Command palette (type to search, `↑`/`↓`, `Enter`) |
| `Ctrl/⌘ P` | Search the workspace |
| `Ctrl/⌘ N` / `Ctrl/⌘ O` | New project / open projects |
| `Ctrl/⌘ S` | Save the current editor |
| `Shift ?` | All shortcuts |
| `Space` | Play/stop the timeline |
| `Tab` (first press) | **Skip to content** link |

## 10. Automation

Everything above can be scripted without the window: see the
[CLI reference](CLI.md) and the [runtime API](API.md).
