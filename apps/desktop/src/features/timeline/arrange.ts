import type { EditableClip } from "./edit";

export const MIN_ZOOM = 4; // px per second
export const MAX_ZOOM = 400;
export const DEFAULT_ZOOM = 40;
export const MAX_POSITION = 3600;
/** Shortest clip the editor will produce by trimming, in seconds. */
export const MIN_CLIP = 0.05;

export function clampZoom(zoom: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
}

/** Zoom steps by roughly a third, so ten steps cover the whole range. */
export function stepZoom(zoom: number, direction: 1 | -1): number {
  return clampZoom(
    Math.round(zoom * (direction > 0 ? 1.4 : 1 / 1.4) * 100) / 100,
  );
}

const NICE = [0.1, 0.25, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600];

/** Grid spacing (seconds) that keeps major ticks at least `minPx` apart. */
export function gridStep(zoom: number, minPx = 80): number {
  return NICE.find((step) => step * zoom >= minPx) ?? NICE[NICE.length - 1];
}

export function rulerTicks(
  zoom: number,
  duration: number,
): { time: number; major: boolean }[] {
  const major = gridStep(zoom);
  const minor = major / (major >= 1 && major % 5 === 0 ? 5 : 4);
  const ticks = [];
  const count = Math.ceil(duration / minor);
  for (let i = 0; i <= count && i <= 4000; i++) {
    const time = Math.round(i * minor * 1000) / 1000;
    ticks.push({
      time,
      major: Math.abs(time / major - Math.round(time / major)) < 1e-6,
    });
  }
  return ticks;
}

/** "75.5" → "1:15.5" at fine zoom, "1:15" otherwise. */
export function formatTimecode(seconds: number, step = 1): string {
  const sign = seconds < 0 ? "-" : "";
  const value = Math.abs(seconds);
  const minutes = Math.floor(value / 60);
  const rest = value - minutes * 60;
  const decimals = step < 1 ? (step < 0.25 ? 2 : 1) : 0;
  const secondsText = rest
    .toFixed(decimals)
    .padStart(decimals ? 3 + decimals : 2, "0");
  return `${sign}${minutes}:${secondsText}`;
}

/**
 * Snaps to the grid, and to any `targets` (clip edges, markers, playhead) that
 * lie within `tolerance` seconds. Targets win over the grid when both are near.
 */
export function snapTime(
  time: number,
  options: { grid?: number; targets?: number[]; tolerance: number },
): number {
  let best = time;
  let distance = options.tolerance;
  for (const target of options.targets ?? []) {
    const d = Math.abs(target - time);
    if (d <= distance) {
      best = target;
      distance = d;
    }
  }
  if (best !== time) return best;
  if (options.grid) {
    const snapped = Math.round(time / options.grid) * options.grid;
    if (Math.abs(snapped - time) <= options.tolerance)
      return Math.round(snapped * 1000) / 1000;
  }
  return time;
}

export function clipLength(clip: EditableClip): number {
  return clip.trim_end - clip.trim_start;
}

export function clipEdges(clips: EditableClip[], exclude?: number): number[] {
  return clips.flatMap((clip, index) =>
    index === exclude ? [] : [clip.offset, clip.offset + clipLength(clip)],
  );
}

const round = (value: number) => Math.round(value * 1000) / 1000;

export function moveClip<T extends EditableClip>(clip: T, offset: number): T {
  const length = clipLength(clip);
  return {
    ...clip,
    offset: round(Math.min(MAX_POSITION - length, Math.max(0, offset))),
  };
}

/** Drag the left edge to `time`: the clip start moves, the source end stays. */
export function trimClipStart<T extends EditableClip>(
  clip: T,
  time: number,
): T {
  const end = clip.offset + clipLength(clip);
  const earliest = Math.max(0, clip.offset - clip.trim_start);
  const start = Math.min(end - MIN_CLIP, Math.max(earliest, time));
  const trimStart = clip.trim_start + (start - clip.offset);
  const length = clip.trim_end - trimStart;
  return {
    ...clip,
    offset: round(start),
    trim_start: round(trimStart),
    fade_in: round(Math.min(clip.fade_in, length)),
    fade_out: round(Math.min(clip.fade_out, length)),
  };
}

/** Drag the right edge to `time`, bounded by the source length. */
export function trimClipEnd<T extends EditableClip>(
  clip: T,
  time: number,
  sourceDuration: number,
): T {
  const latest = clip.offset + (sourceDuration - clip.trim_start);
  const end = Math.max(clip.offset + MIN_CLIP, Math.min(latest, time));
  const trimEnd = clip.trim_start + (end - clip.offset);
  const length = trimEnd - clip.trim_start;
  return {
    ...clip,
    trim_end: round(trimEnd),
    fade_in: round(Math.min(clip.fade_in, length)),
    fade_out: round(Math.min(clip.fade_out, length)),
  };
}

/** Fade handles: dragging inward from an edge sets the fade length. */
export function setFade<T extends EditableClip>(
  clip: T,
  side: "fade_in" | "fade_out",
  seconds: number,
): T {
  const other = side === "fade_in" ? clip.fade_out : clip.fade_in;
  const limit = Math.min(60, clipLength(clip) - other);
  return { ...clip, [side]: round(Math.min(limit, Math.max(0, seconds))) };
}

export function gainToDb(gain: number): number {
  return gain > 0 ? 20 * Math.log10(gain) : -Infinity;
}
