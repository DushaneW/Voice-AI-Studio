# Troubleshooting

Most problems show a short message in the app. The table below maps the
underlying error code (visible in **Jobs** and in diagnostic reports) to the
usual cause and fix. For anything else, export **Diagnostics → Export report**
and open an issue. The report contains no audio, transcripts or file paths.

## The app does not start

| Symptom or code | Cause | Fix |
| --- | --- | --- |
| `runtime_executable_missing` | The bundled runtime was removed or quarantined | Reinstall NEXUS; allow it in your antivirus |
| `runtime_executable_denied` | The OS blocked the runtime | macOS: `xattr -cr /Applications/NEXUS.app`; Windows: unblock in file properties |
| `runtime_launch_failed` / `runtime_unavailable` | The runtime crashed or another NEXUS window owns the workspace | Close other NEXUS windows and CLI sessions, then **Restart runtime** |
| `workspace_in_use` (CLI) | The desktop app has the workspace open | Close the app before running `nexus` on the same `--data-dir` |
| "Open NEXUS desktop…" banner | The UI runs in a plain browser | Use `npm run desktop`, or `npm run demo` for sample data |

## Import, recording and playback

| Code | Cause | Fix |
| --- | --- | --- |
| `ffmpeg_required` | Importing MP3/M4A/FLAC/OGG/AAC or exporting non-WAV without FFmpeg | Install FFmpeg (`winget install Gyan.FFmpeg`, `brew install ffmpeg`, `apt install ffmpeg`) and restart NEXUS |
| `invalid_wav`, `truncated_wav` | The file is not 16-bit PCM WAV or is damaged | Re-export it from your editor as WAV, or import the original compressed file with FFmpeg installed |
| `media_size_or_path` | File over 512 MB, a link, or not a regular file | Split long recordings; copy the file locally first |
| `recording_permission` | The OS denied microphone access | Allow NEXUS in the system privacy settings, then retry |
| `recording_device` | The selected microphone disappeared | Reconnect it or pick another input |
| `preview_memory_limit` | Timeline preview would need too much memory | Render the mix instead of previewing, or shorten the timeline |

## AI jobs and models

| Code | Cause | Fix |
| --- | --- | --- |
| `model_not_installed` | The job needs a model that is missing | Install it in **Models** |
| `model_downloads_disabled` | **Allow model downloads** is off | Turn it on in **Settings** or install offline |
| `model_checksum_mismatch`, `model_download_failed` | Interrupted or corrupted download | **Repair** the model; it re-downloads only damaged files |
| `unsupported_device` | CUDA chosen but not available for this model | Select CPU |
| `voice_not_found` | The voice id is not in the installed voice pack | Pick a voice from the list; reinstall Kokoro if the list is empty |
| `voice_blend_unsupported` | The installed kokoro-onnx cannot mix voices | Use a single voice, or update kokoro-onnx |
| Transcript contains invented sentences in silence | Whisper hallucination on long pauses | Enable **Skip silence** |

## Editing and rendering

| Code | Cause | Fix |
| --- | --- | --- |
| `document_revision_conflict`, `transcript_revision_conflict` | The document changed in another window or by restore | Reload; your unsaved edits are kept as a recovery draft |
| `invalid_clip` | Clip timing, gain or fades are out of range | Check offsets and that trims stay within the source |
| `split_outside_clip`, `split_crosses_fade` | The playhead is outside the clip or inside a fade | Move the playhead and split again |
| `render_size_limit` | The mix would exceed 512 MB | Shorten the timeline or use a lower sample rate / mono |
| `invalid_loudness_target` | Unsupported target | Use -14, -16, -19 or -23 LUFS |
| `invalid_silence_options` | *Shorten pauses* settings out of range | Keep "leave pauses of" ≤ "shorten pauses longer than" |
| `encode_failed` | FFmpeg could not encode with the chosen settings | Try another preset; check that your FFmpeg build includes the encoder (`ffmpeg -encoders`) |

## Projects and backups

| Code | Cause | Fix |
| --- | --- | --- |
| `active_jobs` | The project or file still has running jobs | Wait for or cancel them in **Jobs** |
| `asset_used_in_document` | The file is used on the timeline or in a production | Remove it there first |
| `backup_checksum_mismatch` | The archive was modified or damaged | Use another copy of the `.nexus` file |
| `project_in_trash`, `restore_project_first` | The project is in the trash | Restore it from **Trash** |

## Collecting details for a bug report

1. Reproduce the problem once.
2. **Diagnostics → Export report** and attach the JSON file.
3. Note your NEXUS version (status bar), OS and the exact steps.
4. Do not attach recordings, transcripts or model files.
