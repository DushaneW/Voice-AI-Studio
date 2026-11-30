# AI models

NEXUS runs inference locally. Models are listed in
[`runtime/nexus_runtime/catalog.json`](../runtime/nexus_runtime/catalog.json);
the app downloads nothing that is not in that file.

| Model | Engine | Task | Download | Devices | Languages | License |
| --- | --- | --- | --- | --- | --- | --- |
| Whisper Tiny (`whisper-tiny`) | faster-whisper (CTranslate2) | Transcription, translation to English | ~78 MB, 4 files | CPU, CUDA | 99 | MIT |
| Kokoro v1.0 INT8 (`kokoro-v1`) | kokoro-onnx (ONNX Runtime) | Speech synthesis | ~120 MB, 2 files | CPU | en-us, en-gb, fr-fr, ja, zh, es, hi, it, pt-br | Apache-2.0 (model), MIT (adapter) |

## How downloads work

- Every file has a pinned URL (Hugging Face revision or GitHub release tag), an
  exact size and a SHA-256 checksum. A file that does not match is rejected.
- Downloads run in the model lane of the job queue, can be paused and resumed,
  and continue from the partial file after a restart.
- **Verify** re-checks installed files; **Repair** re-downloads only damaged
  files; **Uninstall** removes them and drops the cached engine.
- Files live in `<workspace>/models/<model id>/`. Nothing is fetched at import
  time and Whisper is loaded with `local_files_only`, so an installed model
  never contacts the network.
- **Settings → Allow model downloads** turns all downloads off. In-flight reads
  stop at the next checkpoint (up to about 30 seconds); installed models keep
  working.

## Engine notes

- **Whisper** uses INT8 on CPU and FP16 on CUDA. CUDA appears only when
  CTranslate2 reports a device; it is exposed but not certified on every driver.
  Options: language (or automatic detection), *translate to English*, and *skip
  silence* (Silero VAD bundled with faster-whisper; no extra download).
- **Kokoro** runs on the ONNX Runtime CPU provider with four threads. Voices
  come from `voices-v1.0.bin`; the first letter of a voice id is its language
  (`a` US English, `b` British English, `f` French, `j` Japanese, `z` Chinese,
  `e` Spanish, `h` Hindi, `i` Italian, `p` Brazilian Portuguese). Voice
  blending mixes two voices' style vectors and needs a kokoro-onnx build that
  exposes `get_voice_style`; otherwise NEXUS reports `voice_blend_unsupported`.
- Loaded engines are cached per model, path and device and reused between jobs.

## Adding a model

1. Add an entry to `catalog.json` with pinned file URLs, sizes and SHA-256.
2. If it needs a new engine, register an adapter in
   `runtime/nexus_runtime/engines/__init__.py` (`EngineAdapter`, protocol 1).
   Optional imports belong inside the adapter's callables, so the runtime still
   starts without the package.
3. Add tests with a fake engine (see `runtime/tests/test_engine_cache.py`); CI
   does not download model weights.
4. Check the license allows redistribution of outputs for your use case and
   record it in the catalog entry.
