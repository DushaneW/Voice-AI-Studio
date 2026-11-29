"""Shorten long pauses in a PCM16 WAV ("tighten" a recording).

Two streaming passes keep memory bounded: the first measures the RMS level of
every 10 ms frame, the second copies only the frames that survive. Pauses
longer than `min_silence` are shortened to `keep` seconds, split evenly at both
ends so speech onsets and decays are never cut. Short cross-fades at each cut
avoid clicks.
"""

import wave

from .errors import DomainError

FRAME_SECONDS = 0.01
FADE_SECONDS = 0.005


def _levels(reader, frame):
    import numpy as np

    channels = reader.getnchannels()
    levels = []
    while data := reader.readframes(frame * 2048):
        samples = np.frombuffer(data, dtype="<i2").astype(np.float64) / 32768
        samples = samples.reshape(-1, channels).mean(axis=1)
        whole = len(samples) // frame * frame
        if whole:
            blocks = samples[:whole].reshape(-1, frame)
            levels.append(np.sqrt(np.mean(blocks**2, axis=1)))
        if len(samples) > whole:
            levels.append(np.array([np.sqrt(np.mean(samples[whole:] ** 2))]))
    if not levels:
        return np.zeros(0)
    with np.errstate(divide="ignore"):
        return 20 * np.log10(np.concatenate(levels))


def plan(levels_db, threshold_db, min_silence, keep):
    """Per-frame keep mask and the number of shortened pauses."""
    import numpy as np

    silent = levels_db < threshold_db
    mask = np.ones(len(levels_db), dtype=bool)
    shortest = max(1, round(min_silence / FRAME_SECONDS))
    margin = round(keep / FRAME_SECONDS / 2)
    regions = 0
    index = 0
    while index < len(silent):
        if not silent[index]:
            index += 1
            continue
        end = index
        while end < len(silent) and silent[end]:
            end += 1
        if end - index >= shortest and end - index > 2 * margin:
            mask[index + margin : end - margin] = False
            regions += 1
        index = end
    return mask, regions


def tighten(source, target, threshold_db, min_silence, keep, progress, cancelled):
    import numpy as np

    if not -80 <= threshold_db <= -10 or not 0.1 <= min_silence <= 10:
        raise DomainError("invalid_silence_options")
    if not 0 <= keep <= min_silence:
        raise DomainError("invalid_silence_options")
    with wave.open(str(source), "rb") as reader:
        if reader.getsampwidth() != 2:
            raise DomainError("pcm16_required")
        rate, channels = reader.getframerate(), reader.getnchannels()
        frame = max(1, round(rate * FRAME_SECONDS))
        total = reader.getnframes()
        levels = _levels(reader, frame)
    if cancelled():
        raise InterruptedError
    progress(0.3)
    mask, regions = plan(levels, threshold_db, min_silence, keep)
    fade = max(1, round(rate * FADE_SECONDS))
    ramp = np.linspace(0, 1, fade)[:, None]
    kept_frames = 0
    with wave.open(str(source), "rb") as reader, wave.open(str(target), "wb") as out:
        out.setnchannels(channels)
        out.setsampwidth(2)
        out.setframerate(rate)
        for position, keep_frame in enumerate(mask):
            data = reader.readframes(frame)
            if not keep_frame:
                continue
            samples = np.frombuffer(data, dtype="<i2").reshape(-1, channels)
            # Fade around each cut so joined pieces do not click.
            if position > 0 and not mask[position - 1]:
                head = min(fade, len(samples))
                samples = samples.astype(np.float64)
                samples[:head] *= ramp[:head]
            if position + 1 < len(mask) and not mask[position + 1]:
                tail = min(fade, len(samples))
                samples = np.asarray(samples, dtype=np.float64)
                samples[-tail:] *= ramp[:tail][::-1]
            out.writeframes(np.round(samples).astype("<i2").tobytes())
            kept_frames += len(samples)
            if position % 2000 == 0:
                if cancelled():
                    raise InterruptedError
                progress(0.3 + 0.7 * position / max(1, len(mask)))
    progress(1)
    before = total / rate
    after = kept_frames / rate
    return {
        "regions": regions,
        "duration_before": round(before, 3),
        "duration": round(after, 3),
        "removed_seconds": round(max(0.0, before - after), 3),
        "sample_rate": rate,
        "threshold_db": threshold_db,
    }


def describe(name):
    stem = name[:-4] if name.lower().endswith(".wav") else name
    return f"{stem} (tightened).wav"[:200]

