"""Integrated loudness (ITU-R BS.1770-4 / EBU R128) and loudness normalization.

Measurement reads PCM16 WAV files block by block, so memory stays bounded for
long mixes. K-weighting is applied in the frequency domain to each 400 ms
gating block (75 % overlap): the block's mean square after filtering equals the
power-weighted sum of its spectrum (Parseval). This matches a time-domain IIR
implementation to within a few hundredths of an LU for programme material,
without a per-sample Python loop or a SciPy dependency.
"""

import math
import os
import wave
from pathlib import Path

from .errors import DomainError

ABSOLUTE_GATE = -70.0
RELATIVE_GATE = -10.0
BLOCK_SECONDS = 0.4
STEP_SECONDS = 0.1
TARGETS = (-14.0, -16.0, -19.0, -23.0)
DEFAULT_CEILING = -1.0
_CHUNK = 65536


def _biquad_response(coefficients, w):
    import numpy as np

    b0, b1, b2, a0, a1, a2 = coefficients
    z1 = np.exp(-1j * w)
    z2 = z1 * z1
    return (b0 + b1 * z1 + b2 * z2) / (a0 + a1 * z1 + a2 * z2)


def k_weighting_power(rate, size):
    """|H(f)|² of the BS.1770 pre-filter (high shelf + RLB high-pass)."""
    import numpy as np

    w = 2 * np.pi * np.fft.rfftfreq(size, 1 / rate) / rate
    # Stage 1: high shelf, +4 dB above ~1.5 kHz.
    gain, q, fc = 4.0, 1 / math.sqrt(2), 1500.0
    a = 10 ** (gain / 40)
    w0 = 2 * math.pi * fc / rate
    alpha = math.sin(w0) / (2 * q)
    cos = math.cos(w0)
    root = 2 * math.sqrt(a) * alpha
    shelf = (
        a * ((a + 1) + (a - 1) * cos + root),
        -2 * a * ((a - 1) + (a + 1) * cos),
        a * ((a + 1) + (a - 1) * cos - root),
        (a + 1) - (a - 1) * cos + root,
        2 * ((a - 1) - (a + 1) * cos),
        (a + 1) - (a - 1) * cos - root,
    )
    # Stage 2: revised low-frequency B-curve high-pass at 38 Hz.
    q, fc = 0.5, 38.0
    w0 = 2 * math.pi * fc / rate
    alpha = math.sin(w0) / (2 * q)
    cos = math.cos(w0)
    highpass = (
        (1 + cos) / 2,
        -(1 + cos),
        (1 + cos) / 2,
        1 + alpha,
        -2 * cos,
        1 - alpha,
    )
    response = _biquad_response(shelf, w) * _biquad_response(highpass, w)
    return np.abs(response) ** 2


def _block_power(block, weights):
    """Mean square of the K-weighted block, per channel."""
    import numpy as np

    size = len(block)
    spectrum = np.abs(np.fft.rfft(block, axis=0)) ** 2
    scale = np.full(len(weights), 2.0)
    scale[0] = 1.0
    if size % 2 == 0:
        scale[-1] = 1.0
    return (spectrum * (weights * scale)[:, None]).sum(axis=0) / (size * size)


def _frames(reader):
    import numpy as np

    channels = reader.getnchannels()
    while True:
        data = reader.readframes(_CHUNK)
        if not data:
            return
        yield (
            np.frombuffer(data, dtype="<i2").astype(np.float64).reshape(-1, channels)
            / 32768
        )


def measure(path):
    """Return integrated loudness (LUFS, or None if silent) and sample peak (dBFS)."""
    import numpy as np

    with wave.open(str(path), "rb") as reader:
        if reader.getsampwidth() != 2:
            raise DomainError("unsupported_wav")
        rate = reader.getframerate()
        channels = reader.getnchannels()
        block = int(round(BLOCK_SECONDS * rate))
        step = int(round(STEP_SECONDS * rate))
        weights = k_weighting_power(rate, block)
        # BS.1770 channel weights: 1.0 for L/R/C; surround is out of scope.
        pending = np.zeros((0, channels))
        powers = []
        peak = 0.0
        for chunk in _frames(reader):
            if len(chunk):
                peak = max(peak, float(np.abs(chunk).max()))
            pending = np.concatenate([pending, chunk])
            while len(pending) >= block:
                powers.append(float(_block_power(pending[:block], weights).sum()))
                pending = pending[step:]
    peak_db = 20 * math.log10(peak) if peak > 0 else None
    if not powers:
        return {"integrated_lufs": None, "sample_peak_dbfs": peak_db, "blocks": 0}
    powers = np.array(powers)
    with np.errstate(divide="ignore"):
        loudness = -0.691 + 10 * np.log10(powers)
    gated = powers[loudness > ABSOLUTE_GATE]
    if not len(gated):
        return {
            "integrated_lufs": None,
            "sample_peak_dbfs": peak_db,
            "blocks": len(powers),
        }
    relative = -0.691 + 10 * math.log10(gated.mean()) + RELATIVE_GATE
    final = powers[(loudness > ABSOLUTE_GATE) & (loudness > relative)]
    integrated = -0.691 + 10 * math.log10(final.mean())
    return {
        "integrated_lufs": round(integrated, 2),
        "sample_peak_dbfs": None if peak_db is None else round(peak_db, 2),
        "blocks": len(powers),
    }


def normalization_gain(measurement, target, ceiling=DEFAULT_CEILING):
    """Gain in dB that reaches `target` LUFS without the peak exceeding `ceiling`."""
    if target not in TARGETS:
        raise DomainError("invalid_loudness_target")
    loudness = measurement["integrated_lufs"]
    peak = measurement["sample_peak_dbfs"]
    if loudness is None or peak is None:
        return 0.0
    return round(min(target - loudness, ceiling - peak), 3)


def apply_gain(path, gain_db, cancelled=lambda: False):
    """Scale a PCM16 WAV in place (via a temporary file) by `gain_db`."""
    import numpy as np

    if gain_db == 0:
        return
    path = Path(path)
    temporary = path.with_name(path.name + ".gain")
    factor = 10 ** (gain_db / 20)
    try:
        with (
            wave.open(str(path), "rb") as reader,
            wave.open(str(temporary), "wb") as writer,
        ):
            writer.setparams(reader.getparams())
            for chunk in _frames(reader):
                if cancelled():
                    raise InterruptedError
                scaled = np.clip(chunk * factor, -1, 32767 / 32768)
                writer.writeframes(
                    np.round(scaled * 32768).astype("<i2").tobytes()
                )
        os.replace(temporary, path)
    finally:
        temporary.unlink(missing_ok=True)


def normalize(path, target, ceiling=DEFAULT_CEILING, cancelled=lambda: False):
    before = measure(path)
    gain = normalization_gain(before, target, ceiling)
    apply_gain(path, gain, cancelled)
    after = measure(path) if gain else before
    return {
        "loudness_target": target,
        "loudness_before": before["integrated_lufs"],
        "loudness_after": after["integrated_lufs"],
        "peak_after_dbfs": after["sample_peak_dbfs"],
        "normalization_gain_db": gain,
    }
