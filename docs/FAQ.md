# FAQ

[Polski](pl/FAQ.md)

### Does NEXUS send my audio anywhere?

No. Recording, analysis, synthesis, transcription, mixing and export all run on
your computer. The only network traffic is downloading the models you choose to
install, from the pinned URLs in the model catalog, and you can switch that off
in **Settings**. There is no telemetry and no account.

### Which languages can it transcribe and speak?

Whisper Tiny recognises 99 languages, including Polish, and can translate any
of them into English. Kokoro speaks US and British English, French, Spanish,
Italian, Brazilian Portuguese, Hindi, Japanese and Chinese. Polish speech
synthesis is not available in the current voice pack. See [AI models](MODELS.md).

### Do I need a GPU?

No. Everything runs on the CPU. Whisper can use an NVIDIA GPU (CUDA) when one is
detected, which makes long transcriptions faster.

### Why do I need FFmpeg?

NEXUS stores audio as uncompressed WAV. FFmpeg is used only to convert MP3, M4A,
FLAC, OGG and AAC when importing, and to encode MP3, AAC, Ogg, Opus and FLAC when
exporting. Without it, WAV import and export still work.

### What loudness should I export at?

Use the presets: **−16 LUFS** for podcasts, **−14 LUFS** for YouTube and music
streaming, **−19 LUFS** for mono speech and ACX audiobooks, **−23 LUFS** for
broadcast (EBU R128). NEXUS measures loudness with the ITU-R BS.1770 method and
keeps peaks below −1 dBFS (−3 dBFS for ACX).

### Can I use generated voices commercially?

NEXUS itself is MIT licensed. The Kokoro model is Apache-2.0 and Whisper is MIT,
but check the license of each model and any rules of the platform you publish
on. Do not use synthetic voices to impersonate real people.

### Where are my files?

Everything lives in the workspace folder chosen by the app (projects, managed
WAV files, models, cache and logs). **Settings → Storage usage** shows how much space
each part uses and can clear the waveform cache. Use **Back up active project**
to move a project to another computer.

### Can I script NEXUS?

Yes. Close the app and use the `nexus` CLI on the same workspace: import,
analyse, synthesise, transcribe, shorten pauses, export with presets and run
workflows. See the [CLI reference](CLI.md).

### How do I try the interface without installing anything?

From a source checkout: `cd apps/desktop && npm install && npm run demo`, then
open `http://127.0.0.1:1420`. Demo mode uses sample data and needs neither Rust
nor Python.

### Something went wrong. What now?

See [Troubleshooting](TROUBLESHOOTING.md) for error codes and fixes, or open an
issue with the exported diagnostics report.
