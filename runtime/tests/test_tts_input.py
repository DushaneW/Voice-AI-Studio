import pytest
from nexus_runtime.api import TTSInput
from pydantic import ValidationError

BASE = {"project_id": "p"}


def test_plain_text_with_optional_blend():
    data = TTSInput(
        **BASE,
        text="Hello",
        voice="af_heart",
        blend={"voice": "bm_george", "weight": 0.3},
    )
    assert data.model_dump()["blend"] == {"voice": "bm_george", "weight": 0.3}


def test_dialogue_script():
    data = TTSInput(
        **BASE,
        script=[
            {"voice": "af_heart", "text": "Hi."},
            {"voice": "bm_george", "text": "Hello.", "pause": 1},
        ],
    )
    assert data.script[0].pause == 0.35
    assert data.voice is None


@pytest.mark.parametrize(
    "payload",
    [
        {},
        {"text": "Hi"},
        {"voice": "af_heart"},
        {
            "text": "Hi",
            "voice": "af_heart",
            "script": [{"voice": "af_heart", "text": "x"}],
        },
        {"script": []},
        {"script": [{"voice": "BAD", "text": "x"}]},
        {"script": [{"voice": "af_heart", "text": "x", "pause": 9}]},
        {"script": [{"voice": "af_heart", "text": "x" * 5000}] * 5},
        {
            "text": "Hi",
            "voice": "af_heart",
            "blend": {"voice": "bm_george", "weight": 1},
        },
    ],
)
def test_rejects_ambiguous_or_oversized_requests(payload):
    with pytest.raises(ValidationError):
        TTSInput(**BASE, **payload)


def test_asset_names_for_text_and_dialogue():
    from nexus_runtime.jobs import speech_asset_name

    assert speech_asset_name({"text": "Hello   world"}) == "Speech - Hello world.wav"
    assert (
        speech_asset_name(
            {"text": None, "script": [{"text": "Good\nmorning", "voice": "af_x"}]}
        )
        == "Dialogue - Good morning.wav"
    )
