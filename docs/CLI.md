# NEXUS CLI reference

The `nexus` command automates a workspace without the desktop app. It uses the
same validation, job queue and storage rules as the GUI.

```sh
nexus --data-dir /path/to/workspace <command> [options]
```

- `--data-dir` is required and must point at a NEXUS workspace (it is created
  on first use).
- **Close the desktop app first.** The CLI takes the workspace lock and exits
  with `workspace_in_use` while the app owns the directory.
- Every command prints one JSON object. Success goes to stdout as
  `{"ok": true, "result": …}`. Failure goes to stderr as
  `{"ok": false, "error": "<code>"}` with exit code `1` (`130` when interrupted).

From a source checkout, run it as `python -m nexus_runtime.cli` from `runtime/`.

## Projects and media

| Command | Description |
| --- | --- |
| `projects list` | List projects. |
| `projects create <name>` | Create a project and print it. |
| `import <project_id> <source.wav>` | Copy a PCM16 WAV into the project (SHA-256 verified). |
| `analyze <asset_id>` | Measure peaks, RMS and integrated loudness, and store the result as a job. |
| `loudness <asset_id>` | Print integrated loudness (LUFS) and sample peak (dBFS). |
| `loudness <asset_id> --normalize <target> --output <file.wav>` | Write a loudness-normalized copy. The managed asset is never modified. |
| `export <asset_id>… --output-dir <dir> [--preset podcast] [--format F] [--bitrate K]` | Encode assets with a delivery preset (`podcast`, `podcast_mono`, `video`, `audiobook_acx`, `broadcast`, `archive`) into a folder. Existing files are never overwritten. Requires FFmpeg. |
| `tighten <asset_id> [--threshold-db -45] [--min-silence 0.8] [--keep 0.3]` | Import a copy with pauses longer than `--min-silence` seconds shortened to `--keep` seconds. Audio below `--threshold-db` counts as silence. |
| `backup <project_id> <output.nexus>` | Write a checksummed project archive. Existing files are never overwritten. |
| `restore <archive.nexus>` | Restore an archive as a new project. |

### Loudness targets

`--normalize` accepts the same targets as the timeline renderer:

| Target | Typical use |
| --- | --- |
| `-14` | Music streaming services |
| `-16` | Podcasts and spoken word |
| `-19` | Mono speech, audiobooks |
| `-23` | Broadcast, EBU R128 |

Gain is limited so the sample peak stays at or below −1 dBFS. Quiet material
with high peaks can therefore end up below the target; the result reports
`loudness_after` and `normalization_gain_db`, so you can check.

## AI jobs

| Command | Description |
| --- | --- |
| `engines` | List registered inference engines and their operations. |
| `models` | List models and installation state. |
| `tts <project_id> (--text TEXT \| --text-file FILE) [--voice V] [--language L] [--speed S] [--model M] [--wait]` | Queue Kokoro speech synthesis. |
| `transcribe <asset_id> [--language L] [--model M] [--device cpu\|cuda] [--wait]` | Queue Whisper transcription. Translation and silence skipping are available in the app and the API (`task`, `skip_silence`). |
| `jobs` | List jobs. |
| `worker [--limit N]` | Run queued jobs until the queue is empty or `N` jobs finished. Exits `1` with `automation_failed` if any job failed. |

Without `--wait`, `tts` and `transcribe` only queue the job. Run `worker`
afterwards, or open the desktop app, to process it.

## Workflows

| Command | Description |
| --- | --- |
| `workflows templates` | List built-in and saved templates. |
| `workflows template-import <file.json>` | Save a template definition. |
| `workflows template-export <template_id> <file.json>` | Export a template. |
| `workflows run <project_id> <template_id> --input <asset_id or text> [--input …] [--request-key K] [--wait]` | Start a run over one or more inputs. Re-using a request key returns the existing run. |
| `workflows list <project_id> [--before CURSOR]` | Page through runs. |
| `workflows status <run_id>` | Show a run and its jobs. |
| `workflows cancel <run_id>` | Cancel queued and running jobs of a run. |
| `workflows retry <run_id> [--request-key K] [--wait]` | Retry the failed items of a run. |

## Examples

```sh
# Import, analyse and check loudness
nexus --data-dir ~/NEXUS projects create "Episode 42"
nexus --data-dir ~/NEXUS import <project_id> host.wav
nexus --data-dir ~/NEXUS loudness <asset_id>

# Deliver a podcast master at -16 LUFS
nexus --data-dir ~/NEXUS loudness <asset_id> --normalize -16 --output episode-42.wav

# Batch synthesis, then process the queue
nexus --data-dir ~/NEXUS tts <project_id> --text-file chapter-1.txt --voice af_heart
nexus --data-dir ~/NEXUS worker
```
