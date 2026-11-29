import json
import subprocess
import sys

from nexus_runtime.locking import workspace_lock
from test_workflow import wav


def cli(root, *args):
    return subprocess.run(
        [
            sys.executable,
            "-m",
            "nexus_runtime.cli",
            "--data-dir",
            str(root),
            *map(str, args),
        ],
        check=False,
        capture_output=True,
        text=True,
        timeout=10,
    )


def result(response):
    assert response.returncode == 0, response.stderr
    return json.loads(response.stdout)["result"]


def test_cli_import_analysis_backup_restore(tmp_path):
    root = tmp_path / "data"
    project = result(cli(root, "projects", "create", "CLI session"))
    asset = result(cli(root, "import", project["id"], wav(tmp_path / "tone.wav")))
    job = result(cli(root, "analyze", asset["id"]))
    assert job["state"] == "completed"
    assert job["result"]["peaks"]
    archive = tmp_path / "session.nexus"
    result(cli(root, "backup", project["id"], archive))
    original = archive.read_bytes()
    failed = cli(root, "backup", project["id"], archive)
    assert failed.returncode == 1
    assert json.loads(failed.stderr)["error"] == "output_exists"
    assert archive.read_bytes() == original
    restored = result(cli(root, "restore", archive))
    assert restored["id"] != project["id"]
    assert len(result(cli(root, "projects", "list"))) == 2


def test_cli_refuses_workspace_owned_by_desktop(tmp_path):
    with workspace_lock(tmp_path):
        response = cli(tmp_path, "projects", "create", "blocked")
    assert response.returncode == 1
    assert json.loads(response.stderr)["error"] == "workspace_in_use"
    assert not (tmp_path / "nexus.sqlite3").exists()


def test_cli_measures_and_normalizes_loudness_into_a_new_file(tmp_path):
    root = tmp_path / "data"
    project = result(cli(root, "projects", "create", "Loudness"))
    asset = result(cli(root, "import", project["id"], wav(tmp_path / "tone.wav")))
    measured = result(cli(root, "loudness", asset["id"]))
    assert set(measured) == {"integrated_lufs", "sample_peak_dbfs", "blocks"}
    output = tmp_path / "loud.wav"
    normalized = result(
        cli(root, "loudness", asset["id"], "--normalize", "-23", "--output", output)
    )
    assert output.exists() and normalized["output"] == str(output)
    assert normalized["loudness_target"] == -23
    repeat = cli(
        root, "loudness", asset["id"], "--normalize", "-23", "--output", output
    )
    assert json.loads(repeat.stderr)["error"] == "output_exists"
    missing = cli(root, "loudness", asset["id"], "--normalize", "-16")
    assert json.loads(missing.stderr)["error"] == "output_required"


def test_cli_tighten_imports_a_shortened_copy(tmp_path):
    import wave

    import numpy as np

    source = tmp_path / "pauses.wav"
    tone = 0.3 * np.sin(np.arange(24000) / 24000 * 2 * np.pi * 220)
    with wave.open(str(source), "wb") as out:
        out.setnchannels(1)
        out.setsampwidth(2)
        out.setframerate(24000)
        signal = np.concatenate([tone, np.zeros(24000 * 3), tone])
        out.writeframes((signal * 32767).astype("<i2").tobytes())
    root = tmp_path / "data"
    project = result(cli(root, "projects", "create", "Tighten"))
    asset = result(cli(root, "import", project["id"], source))
    tightened = result(cli(root, "tighten", asset["id"], "--keep", "0.4"))
    assert tightened["regions"] == 1
    assert tightened["duration"] < 2.5
    assert tightened["asset_id"] != asset["id"]
    bad = cli(root, "tighten", asset["id"], "--threshold-db", "5")
    assert json.loads(bad.stderr)["error"] == "invalid_silence_options"


def test_cli_exports_assets_with_a_preset(tmp_path):
    import shutil

    import pytest

    if shutil.which("ffmpeg") is None:
        pytest.skip("FFmpeg is not installed")
    root = tmp_path / "data"
    project = result(cli(root, "projects", "create", "Deliver"))
    asset = result(cli(root, "import", project["id"], wav(tmp_path / "tone.wav")))
    out = tmp_path / "out"
    exported = result(
        cli(root, "export", asset["id"], "--preset", "archive", "--output-dir", out)
    )
    assert exported[0]["format"] == "flac"
    assert (out / "tone.flac").stat().st_size > 0
    assert sorted(p.name for p in out.iterdir()) == ["tone.flac"]
    again = cli(root, "export", asset["id"], "--preset", "archive", "--output-dir", out)
    assert json.loads(again.stderr)["error"] == "output_exists"
