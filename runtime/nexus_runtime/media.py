"""Bounded, streaming PCM WAV analysis. No FFmpeg or ML inference is simulated."""

from __future__ import annotations

import hashlib
import math
import wave
from pathlib import Path

# Imported at module load (main thread). Importing NumPy for the first time
# from a job worker thread hangs in the packaged Windows runtime.
import numpy as np

MAX_BYTES = 512 * 1024 * 1024


class MediaError(ValueError):
    pass


def probe(path: Path) -> dict:
    if not path.is_file() or path.stat().st_size > MAX_BYTES:
        raise MediaError("media_size_or_path")
    try:
        with wave.open(str(path), "rb") as stream:
            if stream.getsampwidth() != 2 or stream.getcomptype() != "NONE":
                raise MediaError("pcm16_required")
            frames, rate, channels = (
                stream.getnframes(),
                stream.getframerate(),
                stream.getnchannels(),
            )
            if not frames or not 8000 <= rate <= 192000 or not 1 <= channels <= 8:
                raise MediaError("invalid_wav")
            # Verify data length by streaming rather than trusting the WAV header.
            remaining = frames
            while remaining:
                data = stream.readframes(min(remaining, 65536))
                if not data or len(data) % (channels * 2):
                    raise MediaError("truncated_wav")
                remaining -= len(data) // (channels * 2)
            return {
                "duration": frames / rate,
                "sample_rate": rate,
                "channels": channels,
                "frames": frames,
                "size": path.stat().st_size,
            }
    except (wave.Error, EOFError, OSError) as exc:
        raise MediaError("invalid_wav") from exc


def checksum(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as source:
        for block in iter(lambda: source.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def analyze(path: Path, progress, cancelled) -> dict:
    info = probe(path)
    bins = []
    peak, square_sum, sample_count, frames_read = 0, 0.0, 0, 0
    bin_frames = max(1, math.ceil(info["frames"] / 640))
    # Read many bins per call; numpy keeps this fast for hour-long files.
    bins_per_read = max(1, 65536 // bin_frames)
    with wave.open(str(path), "rb") as stream:
        while block := stream.readframes(bin_frames * bins_per_read):
            if cancelled():
                raise InterruptedError
            samples = np.frombuffer(block, dtype="<i2").astype(np.int32)
            frames = len(samples) // info["channels"]
            magnitudes = np.abs(samples)
            for start in range(0, frames, bin_frames):
                chunk = magnitudes[
                    start * info["channels"] : (start + bin_frames) * info["channels"]
                ]
                bins.append(round(int(chunk.max()) / 32768.0, 6))
            peak = max(peak, int(magnitudes.max()))
            square_sum += float(np.square(samples / 32768.0).sum())
            sample_count += len(samples)
            frames_read += frames
            progress(min(1.0, frames_read / info["frames"]))
    rms = math.sqrt(square_sum / sample_count) if sample_count else 0
    loudness = None
    if info["channels"] <= 2:
        from .loudness import measure

        loudness = measure(path)["integrated_lufs"]
    return dict(
        peaks=bins,
        peak_dbfs=20 * math.log10(peak / 32768.0) if peak else None,
        rms_dbfs=20 * math.log10(rms) if rms else None,
        integrated_lufs=loudness,
        **info,
    )
