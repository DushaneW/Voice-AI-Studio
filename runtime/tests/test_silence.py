import wave

import numpy as np
import pytest
from nexus_runtime.errors import DomainError
from nexus_runtime.silence import describe, plan, tighten

RATE = 24000


def write(path, samples):
    with wave.open(str(path), "wb") as out:
        out.setnchannels(1)
        out.setsampwidth(2)
        out.setframerate(RATE)
        out.writeframes((samples * 32767).astype("<i2").tobytes())
    return path


def tone(seconds):
    t = np.arange(int(seconds * RATE)) / RATE
    return 0.3 * np.sin(2 * np.pi * 220 * t)


def run(source, target, **options):
    settings = {"threshold_db": -45, "min_silence": 0.5, "keep": 0.2} | options
    return tighten(source, target, progress=lambda _: None, cancelled=lambda: False, **settings)


def test_long_pauses_are_shortened_and_speech_is_kept(tmp_path):
    signal = np.concatenate(
        [tone(1), np.zeros(RATE * 3), tone(1), np.zeros(RATE // 5), tone(1)]
    )
    source = write(tmp_path / "in.wav", signal)
    result = run(source, tmp_path / "out.wav")
    # Only the 3 s pause qualifies; it shrinks to 0.2 s. The 0.2 s gap stays.
    assert result["regions"] == 1
    assert result["duration_before"] == pytest.approx(6.2)
    assert result["duration"] == pytest.approx(3.4, abs=0.02)
    assert result["removed_seconds"] == pytest.approx(2.8, abs=0.02)
    with wave.open(str(tmp_path / "out.wav")) as audio:
        assert audio.getnframes() / RATE == pytest.approx(result["duration"], abs=0.001)


def test_quiet_file_without_long_pauses_is_unchanged(tmp_path):
    source = write(tmp_path / "in.wav", tone(2))
    result = run(source, tmp_path / "out.wav")
    assert result["regions"] == 0 and result["removed_seconds"] == 0
    with wave.open(str(source)) as a, wave.open(str(tmp_path / "out.wav")) as b:
        assert a.readframes(a.getnframes()) == b.readframes(b.getnframes())


def test_plan_keeps_margins_at_both_ends():
    levels = np.array([0.0] * 5 + [-90.0] * 100 + [0.0] * 5)
    mask, regions = plan(levels, -45, 0.5, 0.2)
    assert regions == 1
    # 10 frames (0.1 s) kept on each side of the pause.
    assert mask[5:15].all() and not mask[15:95].any() and mask[95:].all()


@pytest.mark.parametrize(
    "options",
    [{"threshold_db": 0}, {"min_silence": 20}, {"keep": 2, "min_silence": 1}],
)
def test_invalid_options(tmp_path, options):
    source = write(tmp_path / "in.wav", tone(1))
    with pytest.raises(DomainError):
        run(source, tmp_path / "out.wav", **options)


def test_cancellation(tmp_path):
    source = write(tmp_path / "in.wav", tone(1))
    with pytest.raises(InterruptedError):
        tighten(source, tmp_path / "o.wav", -45, 0.5, 0.2, lambda _: None, lambda: True)


def test_output_name():
    assert describe("Interview.wav") == "Interview (tightened).wav"
    assert describe("raw") == "raw (tightened).wav"


def test_tighten_job_creates_a_new_asset(tmp_path):
    from fastapi.testclient import TestClient
    from nexus_runtime.api import create_app
    from nexus_runtime.core import Core
    from nexus_runtime.jobs import JobRunner

    core = Core(tmp_path / "data")
    project = core.create_project("Pauses")
    signal = np.concatenate([tone(1), np.zeros(RATE * 2), tone(1)])
    asset = core.import_file(project["id"], write(tmp_path / "talk.wav", signal))
    job = core.create_job(
        asset["id"], "tighten", {"threshold_db": -45, "min_silence": 0.5, "keep": 0.2}
    )
    runner = JobRunner(core)
    runner.execute(runner.claim_next())
    done = core.job(job["id"])
    assert done["state"] == "completed", done
    created = core.asset(done["result"]["asset_id"])
    assert created["name"] == "talk (tightened).wav"
    assert created["duration"] == pytest.approx(2.2, abs=0.02)
    assert core.asset(asset["id"])["duration"] == pytest.approx(4)
