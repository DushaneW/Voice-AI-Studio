"""Encode managed WAV assets into delivery formats with FFmpeg.

Exports are written to `<workspace>/exports/<job_id>.<ext>` and handed to the
desktop app, which copies them to a location the user picked. FFmpeg runs
without a shell, reads only the local file and writes only into the exports
folder. Loudness normalization happens on a private PCM copy before encoding.
"""

import shutil
import subprocess
from pathlib import Path

from .errors import DomainError

FORMATS = {
    # id: (extension, ffmpeg codec, ffmpeg muxer, lossy)
    "mp3": ("mp3", "libmp3lame", "mp3", True),
    "m4a": ("m4a", "aac", "ipod", True),
    "ogg": ("ogg", "libvorbis", "ogg", True),
    "opus": ("opus", "libopus", "opus", True),
    "flac": ("flac", "flac", "flac", False),
    "wav": ("wav", "pcm_s16le", "wav", False),
}
BITRATES = (64, 96, 128, 160, 192, 256, 320)
SAMPLE_RATES = (None, 22050, 24000, 44100, 48000)

PRESETS = {
    "podcast": {
        "format": "mp3",
        "bitrate": 128,
        "sample_rate": 44100,
        "channels": None,
        "loudness_target": -16,
        "peak_ceiling": -1.0,
    },
    "podcast_mono": {
        "format": "mp3",
        "bitrate": 96,
        "sample_rate": 44100,
        "channels": 1,
        "loudness_target": -19,
        "peak_ceiling": -1.0,
    },
    "video": {
        "format": "m4a",
        "bitrate": 192,
        "sample_rate": 48000,
        "channels": 2,
        "loudness_target": -14,
        "peak_ceiling": -1.0,
    },
    # ACX: 192 kbps CBR MP3, 44.1 kHz, peaks below -3 dBFS, RMS -23…-18 dB.
    "audiobook_acx": {
        "format": "mp3",
        "bitrate": 192,
        "sample_rate": 44100,
        "channels": 1,
        "loudness_target": -19,
        "peak_ceiling": -3.0,
    },
    "broadcast": {
        "format": "wav",
        "bitrate": None,
        "sample_rate": 48000,
        "channels": None,
        "loudness_target": -23,
        "peak_ceiling": -1.0,
    },
    "archive": {
        "format": "flac",
        "bitrate": None,
        "sample_rate": None,
        "channels": None,
        "loudness_target": None,
        "peak_ceiling": -1.0,
    },
}


def resolve(options):
    """Merge a preset with explicit overrides and validate the result."""
    preset = options.get("preset")
    if preset is not None and preset not in PRESETS:
        raise DomainError("invalid_export_preset")
    merged = {**(PRESETS[preset] if preset else PRESETS["archive"])}
    for key in ("format", "bitrate", "sample_rate", "channels", "loudness_target"):
        if options.get(key) is not None:
            merged[key] = options[key]
    if merged["format"] not in FORMATS:
        raise DomainError("invalid_export_format")
    lossy = FORMATS[merged["format"]][3]
    if lossy:
        merged["bitrate"] = merged["bitrate"] or 192
        if merged["bitrate"] not in BITRATES:
            raise DomainError("invalid_export_bitrate")
    else:
        merged["bitrate"] = None
    if merged["sample_rate"] not in SAMPLE_RATES:
        raise DomainError("invalid_export_sample_rate")
    if merged["format"] == "opus" and merged["sample_rate"] not in (None, 48000):
        # Opus always decodes at 48 kHz; other rates would be resampled anyway.
        merged["sample_rate"] = 48000
    if merged["channels"] not in (None, 1, 2):
        raise DomainError("invalid_export_channels")
    if merged["loudness_target"] not in (None, -14, -16, -19, -23):
        raise DomainError("invalid_loudness_target")
    return {**merged, "preset": preset}


def command(ffmpeg, source, target, settings, title=None):
    extension, codec, muxer, _ = FORMATS[settings["format"]]
    args = [
        ffmpeg,
        "-nostdin",
        "-v",
        "error",
        "-y",
        "-protocol_whitelist",
        "file,pipe",
        "-f",
        "wav",
        "-i",
        str(source),
        "-map",
        "0:a:0",
        "-map_metadata",
        "-1",
        "-c:a",
        codec,
    ]
    if settings["bitrate"]:
        args += ["-b:a", f"{settings['bitrate']}k"]
    if settings["format"] == "mp3":
        # Constant bitrate: required by ACX and the safest choice for players.
        args += ["-abr", "0"]
    if settings["sample_rate"]:
        args += ["-ar", str(settings["sample_rate"])]
    if settings["channels"]:
        args += ["-ac", str(settings["channels"])]
    if title:
        args += ["-metadata", f"title={title[:200]}"]
    args += ["-f", muxer, str(target)]
    return args


def encode(source, target, options, progress, cancelled, title=None):
    """Encode `source` (PCM16 WAV) into `target`; returns the settings used."""
    from .loudness import measure, normalize

    settings = resolve(options)
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        raise DomainError("ffmpeg_required")
    target = Path(target)
    working = target.with_name(target.name + ".source.wav")
    try:
        shutil.copyfile(source, working)
        if cancelled():
            raise InterruptedError
        progress(0.1)
        loudness = None
        if settings["loudness_target"] is not None:
            loudness = normalize(
                working,
                float(settings["loudness_target"]),
                ceiling=settings["peak_ceiling"],
                cancelled=cancelled,
            )
        progress(0.4)
        if cancelled():
            raise InterruptedError
        try:
            subprocess.run(
                command(ffmpeg, working, target, settings, title),
                stdin=subprocess.DEVNULL,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                timeout=900,
                check=True,
            )
        except subprocess.TimeoutExpired as exc:
            raise DomainError("encode_timeout") from exc
        except (subprocess.CalledProcessError, OSError) as exc:
            raise DomainError("encode_failed") from exc
        progress(1)
        result = {
            **{k: v for k, v in settings.items() if k != "peak_ceiling"},
            "extension": FORMATS[settings["format"]][0],
            "bytes": target.stat().st_size,
        }
        if loudness:
            result.update(loudness)
        elif settings["format"] in ("wav", "flac"):
            result["loudness_after"] = measure(working)["integrated_lufs"]
        return result
    except BaseException:
        target.unlink(missing_ok=True)
        raise
    finally:
        working.unlink(missing_ok=True)
