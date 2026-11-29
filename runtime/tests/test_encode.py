import json
import shutil
import subprocess
import wave

import numpy as np
import pytest
from nexus_runtime.encode import PRESETS, command, encode, resolve
from nexus_runtime.errors import DomainError

needs_ffmpeg = pytest.mark.skipif(
    shutil.which("ffmpeg") is None, reason="FFmpeg is not installed"
)


def tone(path, seconds=2, rate=48000, channels=2, amplitude=0.05):
    t = np.arange(int(seconds * rate)) / rate
    mono = amplitude * np.sin(2 * np.pi * 440 * t)
    data = np.repeat(mono[:, None], channels, axis=1)
    with wave.open(str(path), "wb") as out:
        out.setnchannels(channels)
        out.setsampwidth(2)
        out.setframerate(rate)
        out.writeframes((data * 32767).astype("<i2").tobytes())
    return path


def probe(path):
    ffprobe = shutil.which("ffprobe")
    if not ffprobe:
        pytest.skip("ffprobe is not installed")
    output = subprocess.run(
        [ffprobe, "-v", "error", "-show_streams", "-of", "json", str(path)],
        capture_output=True,
        check=True,
        text=True,
    ).stdout
    return json.loads(output)["streams"][0]


def test_presets_resolve_and_overrides_win():
    podcast = resolve({"preset": "podcast"})
    assert podcast["format"] == "mp3" and podcast["loudness_target"] == -16
    custom = resolve({"preset": "podcast", "bitrate": 192, "channels": 1})
    assert custom["bitrate"] == 192 and custom["channels"] == 1
    assert resolve({"format": "flac", "bitrate": 320})["bitrate"] is None
    assert resolve({"format": "opus", "sample_rate": 44100})["sample_rate"] == 48000
    assert set(PRESETS) >= {"podcast", "audiobook_acx", "video", "broadcast"}


@pytest.mark.parametrize(
    "options,error",
    [
        ({"preset": "radio"}, "invalid_export_preset"),
        ({"format": "exe"}, "invalid_export_format"),
        ({"format": "mp3", "bitrate": 100}, "invalid_export_bitrate"),
        ({"format": "mp3", "sample_rate": 8000}, "invalid_export_sample_rate"),
        ({"format": "mp3", "channels": 6}, "invalid_export_channels"),
        ({"format": "mp3", "loudness_target": -10}, "invalid_loudness_target"),
    ],
)
def test_invalid_options(options, error):
    with pytest.raises(DomainError, match=error):
        resolve(options)


def test_command_has_no_shell_and_uses_cbr_mp3(tmp_path):
    args = command("ffmpeg", tmp_path / "a.wav", tmp_path / "b.mp3", resolve({"preset": "audiobook_acx"}), "Chapter 1")
    assert args[:2] == ["ffmpeg", "-nostdin"]
    assert ["-b:a", "192k"] == args[args.index("-b:a") : args.index("-b:a") + 2]
    assert "-abr" in args and "title=Chapter 1" in args
    assert args[-3:] == ["-f", "mp3", str(tmp_path / "b.mp3")]


@needs_ffmpeg
@pytest.mark.parametrize("fmt,codec", [("mp3", "mp3"), ("m4a", "aac"), ("ogg", "vorbis"), ("opus", "opus"), ("flac", "flac")])
def test_encodes_each_format(tmp_path, fmt, codec):
    source = tone(tmp_path / "in.wav")
    target = tmp_path / f"out.{fmt}"
    result = encode(source, target, {"format": fmt}, lambda _: None, lambda: False)
    stream = probe(target)
    assert stream["codec_name"] == codec
    assert result["bytes"] == target.stat().st_size > 0
    assert not (tmp_path / f"out.{fmt}.source.wav").exists()


@needs_ffmpeg
def test_acx_preset_is_mono_44k_and_normalized(tmp_path):
    source = tone(tmp_path / "in.wav")
    target = tmp_path / "book.mp3"
    result = encode(
        source, target, {"preset": "audiobook_acx"}, lambda _: None, lambda: False
    )
    stream = probe(target)
    assert stream["channels"] == 1 and stream["sample_rate"] == "44100"
    assert result["loudness_after"] == pytest.approx(-19, abs=0.2)
    assert result["peak_after_dbfs"] <= -3 + 0.01


@needs_ffmpeg
def test_cancel_leaves_no_files(tmp_path):
    source = tone(tmp_path / "in.wav")
    target = tmp_path / "x.mp3"
    with pytest.raises(InterruptedError):
        encode(source, target, {"preset": "podcast"}, lambda _: None, lambda: True)
    assert sorted(p.name for p in tmp_path.iterdir()) == ["in.wav"]
