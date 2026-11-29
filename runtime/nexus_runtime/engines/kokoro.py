"""Kokoro ONNX synthesis into a managed PCM16 WAV, without remote execution."""

import re
import wave

from ..errors import DomainError


def load_engine(model_path):
    import onnxruntime as ort
    from kokoro_onnx import Kokoro

    ort.disable_telemetry_events()
    settings = ort.SessionOptions()
    settings.intra_op_num_threads = 4
    settings.inter_op_num_threads = 1
    session = ort.InferenceSession(
        str(model_path / "kokoro-v1.0.int8.onnx"),
        sess_options=settings,
        providers=["CPUExecutionProvider"],
    )
    return Kokoro.from_session(session, str(model_path / "voices-v1.0.bin"))


CHUNK_CHARS = 300
_SENTENCE_END = re.compile(r"(?<=[.!?\u3002\uff01\uff1f\u2026])\s+")


def split_text(text, limit=CHUNK_CHARS):
    """Split text at sentence ends into chunks of at most limit characters.

    A single sentence longer than limit is cut at whitespace (or hard-cut when
    it has none), so no chunk exceeds limit and no text is dropped.
    """
    chunks, current = [], ""
    for sentence in _SENTENCE_END.split(" ".join(text.split())):
        while len(sentence) > limit:
            cut = sentence.rfind(" ", 0, limit)
            cut = cut if cut > 0 else limit
            if current:
                chunks.append(current)
                current = ""
            chunks.append(sentence[:cut].strip())
            sentence = sentence[cut:].strip()
        if not sentence:
            continue
        if current and len(current) + 1 + len(sentence) > limit:
            chunks.append(current)
            current = sentence
        else:
            current = (current + " " + sentence).strip()
    if current:
        chunks.append(current)
    return chunks


def resolve_voice(model, voice, blend=None):
    """A voice id, or a style vector mixing `voice` with `blend["voice"]`.

    `blend["weight"]` is the share of the second voice (0 < weight < 1).
    """
    available = model.get_voices()
    if voice not in available:
        raise DomainError("voice_not_found")
    if not blend:
        return voice
    other, weight = blend["voice"], float(blend["weight"])
    if other not in available:
        raise DomainError("voice_not_found")
    if not 0 < weight < 1:
        raise DomainError("invalid_voice_blend")
    style = getattr(model, "get_voice_style", None)
    if style is None:
        raise DomainError("voice_blend_unsupported")
    return style(voice) * (1 - weight) + style(other) * weight


def lines(options):
    """Normalise plain text or a dialogue script into synthesis lines."""
    script = options.get("script")
    if not script:
        return [
            {
                "text": options["text"],
                "voice": options["voice"],
                "blend": options.get("blend"),
                "pause": 0.0,
            }
        ]
    return [
        {
            "text": line["text"],
            "voice": line["voice"],
            "blend": line.get("blend"),
            "pause": float(line.get("pause", 0.35)),
        }
        for line in script
    ]


def synthesize(model_path, options, target, progress, cancelled, engine=None):
    import numpy as np

    from .cache import CACHE

    if cancelled():
        raise InterruptedError
    model = engine or CACHE.get(
        ("kokoro", str(model_path)), lambda: load_engine(model_path)
    )
    plan = []
    for index, line in enumerate(lines(options)):
        voice = resolve_voice(model, line["voice"], line["blend"])
        chunks = split_text(line["text"]) or [line["text"]]
        for position, chunk in enumerate(chunks):
            last = position == len(chunks) - 1
            plan.append((chunk, voice, line["pause"] if last else 0.0, index))
    parts, rate = [], None
    for step, (chunk, voice, pause, _) in enumerate(plan):
        # Cancellation is checked between chunks: one chunk is the longest
        # uninterruptible native call.
        if cancelled():
            raise InterruptedError
        samples, rate = model.create(
            chunk,
            voice=voice,
            speed=options.get("speed", 1.0),
            lang=options.get("language", "en-us"),
        )
        parts.append(samples)
        if pause > 0 and step < len(plan) - 1:
            parts.append(np.zeros(int(round(pause * rate)), dtype=samples.dtype))
        progress(min(0.99, (step + 1) / len(plan)))
    if cancelled():
        raise InterruptedError
    samples = np.concatenate(parts) if len(parts) > 1 else parts[0]
    pcm = (np.clip(samples, -1, 1) * 32767).astype("<i2")
    with wave.open(str(target), "wb") as audio:
        audio.setnchannels(1)
        audio.setsampwidth(2)
        audio.setframerate(rate)
        audio.writeframes(pcm.tobytes())
    progress(1)
    script = options.get("script")
    return {
        "sample_rate": rate,
        "duration": len(samples) / rate,
        "voice": options.get("voice") or script[0]["voice"],
        "voices": sorted({line["voice"] for line in lines(options)}),
        "lines": len(lines(options)),
        "model": options["model_id"],
    }


def voices(model_path):
    import numpy as np

    with np.load(model_path / "voices-v1.0.bin", allow_pickle=False) as data:
        return [
            {
                "id": name,
                "language": {
                    "a": "en-us",
                    "b": "en-gb",
                    "f": "fr-fr",
                    "j": "ja",
                    "z": "zh",
                    "e": "es",
                    "h": "hi",
                    "i": "it",
                    "p": "pt-br",
                }.get(name[0], "unknown"),
                "source": "Kokoro v1.0",
            }
            for name in sorted(data.files)
        ]
