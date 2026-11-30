import json
import shutil
import subprocess
import time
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
    args = command(
        "ffmpeg",
        tmp_path / "a.wav",
        tmp_path / "b.mp3",
        resolve({"preset": "audiobook_acx"}),
        "Chapter 1",
    )
    assert args[:2] == ["ffmpeg", "-nostdin"]
    assert ["-b:a", "192k"] == args[args.index("-b:a") : args.index("-b:a") + 2]
    assert "-abr" in args and "title=Chapter 1" in args
    assert args[-3:] == ["-f", "mp3", str(tmp_path / "b.mp3")]


@needs_ffmpeg
@pytest.mark.parametrize(
    "fmt,codec",
    [
        ("mp3", "mp3"),
        ("m4a", "aac"),
        ("ogg", "vorbis"),
        ("opus", "opus"),
        ("flac", "flac"),
    ],
)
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


@needs_ffmpeg
def test_export_api_encodes_streams_and_cleans_up(tmp_path):
    from fastapi.testclient import TestClient
    from nexus_runtime.api import create_app
    from nexus_runtime.core import Core
    from nexus_runtime.hygiene import cleanup

    token = "t" * 43
    app = create_app(tmp_path / "state", token)
    with TestClient(app, headers={"Authorization": f"Bearer {token}"}) as client:
        project = client.post("/v1/projects", json={"name": "Export"}).json()
        # A display name with characters that are invalid in file names.
        asset = Core(tmp_path / "state").import_file(
            project["id"], tone(tmp_path / "take.wav"), "Take: 1?.wav"
        )
        presets = client.get("/v1/export-presets").json()
        assert "podcast" in presets["presets"] and "mp3" in presets["formats"]
        bad = client.post(
            "/v1/exports", json={"asset_ids": [asset["id"]], "format": "exe"}
        )
        assert bad.status_code == 409
        created = client.post(
            "/v1/exports", json={"asset_ids": [asset["id"]], "preset": "podcast"}
        )
        assert created.status_code == 201
        job_id = created.json()[0]["id"]
        assert client.get(f"/v1/exports/{job_id}/file").status_code == 409
        for _ in range(500):
            job = client.get("/v1/jobs").json()
            state = next(j for j in job if j["id"] == job_id)["state"]
            if state in {"completed", "failed"}:
                break
            time.sleep(0.02)
        assert state == "completed"
        response = client.get(f"/v1/exports/{job_id}/file")
        assert response.status_code == 200
        assert response.content[:3] == b"ID3" or response.content[:2] == b"\xff\xfb"
        assert "Take_%201_.mp3" in response.headers["content-disposition"]
        deleted = client.delete(f"/v1/exports/{job_id}")
        assert deleted.status_code == 204
        assert client.get(f"/v1/exports/{job_id}/file").status_code == 404
    exports = tmp_path / "state" / "exports"
    leftover = exports / f"{job_id}.mp3"
    leftover.write_bytes(b"x")
    keep = exports / "notes.txt"
    keep.write_bytes(b"user")
    cleanup(tmp_path / "state")
    assert not leftover.exists() and keep.exists()
