import math
import wave

import numpy as np
import pytest
from nexus_runtime.errors import DomainError
from nexus_runtime.loudness import (
    measure,
    normalization_gain,
    normalize,
)


def write(path, samples, rate=48000):
    samples = np.atleast_2d(samples.T).T
    with wave.open(str(path), "wb") as out:
        out.setnchannels(samples.shape[1])
        out.setsampwidth(2)
        out.setframerate(rate)
        out.writeframes(
            (np.clip(samples, -1, 32767 / 32768) * 32768).astype("<i2").tobytes()
        )
    return path


def sine(amplitude, seconds=5, rate=48000, frequency=997):
    t = np.arange(int(seconds * rate)) / rate
    return amplitude * np.sin(2 * math.pi * frequency * t)


@pytest.mark.parametrize("rate", [24000, 44100, 48000])
def test_full_scale_sine_reads_minus_3_lufs_per_bs1770(tmp_path, rate):
    # BS.1770: a 0 dBFS 1 kHz sine in one channel reads -3.01 LKFS.
    result = measure(write(tmp_path / "a.wav", sine(1.0, rate=rate), rate))
    assert result["integrated_lufs"] == pytest.approx(-3.01, abs=0.1)
    assert result["sample_peak_dbfs"] == pytest.approx(0, abs=0.01)


def test_level_tracks_amplitude_and_stereo_sums_channels(tmp_path):
    mono = measure(write(tmp_path / "m.wav", sine(0.1)))
    assert mono["integrated_lufs"] == pytest.approx(-23.01, abs=0.1)
    stereo = measure(write(tmp_path / "s.wav", np.stack([sine(0.1)] * 2, 1)))
    assert stereo["integrated_lufs"] == pytest.approx(-20.0, abs=0.1)


def test_gating_ignores_silence(tmp_path):
    signal = np.concatenate([sine(0.1, seconds=3), np.zeros(48000 * 20)])
    result = measure(write(tmp_path / "g.wav", signal))
    # 20 s of silence would pull an ungated mean below -33 LUFS. Gating keeps
    # only signal blocks; the few partly-filled edge blocks legitimately pass
    # the relative gate and lower the result by a fraction of an LU.
    assert -23.5 < result["integrated_lufs"] < -22.9


def test_silence_and_short_files_have_no_loudness(tmp_path):
    assert (
        measure(write(tmp_path / "z.wav", np.zeros(48000)))["integrated_lufs"] is None
    )
    assert (
        measure(write(tmp_path / "short.wav", sine(0.5, seconds=0.2)))[
            "integrated_lufs"
        ]
        is None
    )


def test_gain_respects_target_and_peak_ceiling():
    quiet = {"integrated_lufs": -30.0, "sample_peak_dbfs": -20.0}
    assert normalization_gain(quiet, -16.0) == 14.0
    peaky = {"integrated_lufs": -30.0, "sample_peak_dbfs": -6.0}
    assert normalization_gain(peaky, -16.0) == 5.0
    assert (
        normalization_gain({"integrated_lufs": None, "sample_peak_dbfs": None}, -16.0)
        == 0
    )
    with pytest.raises(DomainError):
        normalization_gain(quiet, -5.0)


def test_normalize_rewrites_file_to_target(tmp_path):
    path = write(tmp_path / "n.wav", sine(0.05))
    result = normalize(path, -16.0)
    assert result["loudness_after"] == pytest.approx(-16.0, abs=0.1)
    assert result["peak_after_dbfs"] <= -1.0 + 0.01
    assert not (tmp_path / "n.wav.gain").exists()


def test_cancelled_normalization_keeps_original(tmp_path):
    path = write(tmp_path / "c.wav", sine(0.05))
    before = path.read_bytes()
    with pytest.raises(InterruptedError):
        normalize(path, -16.0, cancelled=lambda: True)
    assert path.read_bytes() == before
    assert not (tmp_path / "c.wav.gain").exists()
