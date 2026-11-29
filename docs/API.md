# Runtime API

The NEXUS runtime is a FastAPI service bound to `127.0.0.1`. The desktop app
starts it with a random per-launch bearer token and talks to it through the Rust
supervisor, which forwards only an allowlisted set of routes
(`crates/nexus-supervisor/src/lib.rs`, `allowed`).

- **Machine-readable reference:** [`api/openapi.json`](api/openapi.json)
  (OpenAPI 3). Regenerate it with `python scripts/export_openapi.py`; CI fails
  when it is out of date.
- The running runtime does **not** serve `/docs` or `/openapi.json`, so the
  schema never leaks from a user's machine.
- Requests from browser origins are rejected, and every request needs
  `Authorization: Bearer <token>`.
- Expected failures return `409` with `{"detail": "<code>"}`, missing objects
  return `404`, and validation errors return `422`. Error codes are stable and
  translated in `apps/desktop/src/app/i18n`.

Open `api/openapi.json` in any OpenAPI viewer (for example the Swagger Editor)
to browse it.

## Common flows

### Export with a delivery preset

```http
GET  /v1/export-presets                  → presets, formats, bitrates
POST /v1/exports                         {"asset_ids": [...], "preset": "podcast"}
                                         → one "encode" job per asset
GET  /v1/jobs                            → poll until state == "completed"
GET  /v1/exports/{job_id}/file           → encoded file (attachment)
DELETE /v1/exports/{job_id}              → remove the temporary copy
```

Explicit `format`, `bitrate`, `sample_rate`, `channels` and `loudness_target`
override the preset. Encoded files live in `<workspace>/exports/` until they are
deleted or the runtime restarts.

### Speech synthesis

```http
POST /v1/tts  {"project_id": "…", "text": "Hello", "voice": "af_heart"}
POST /v1/tts  {"project_id": "…", "text": "Hello", "voice": "af_heart",
               "blend": {"voice": "bm_george", "weight": 0.3}}
POST /v1/tts  {"project_id": "…", "script": [
                 {"voice": "af_heart", "text": "Hi!", "pause": 0.4},
                 {"voice": "bm_george", "text": "Hello."}]}
```

### Transcription

```http
POST /v1/transcribe {"asset_id": "…", "task": "translate", "skip_silence": true}
```

### Audio tools

```http
POST /v1/assets/{id}/tighten {"threshold_db": -45, "min_silence": 0.8, "keep": 0.3}
POST /v1/timeline/render     {..., "loudness_target": -16}
```
