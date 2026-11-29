import { describe, expect, it } from "vitest";
import {
  MIN_CLIP,
  clampZoom,
  clipEdges,
  formatTimecode,
  gainToDb,
  gridStep,
  moveClip,
  rulerTicks,
  setFade,
  snapTime,
  stepZoom,
  trimClipEnd,
  trimClipStart,
} from "./arrange";

const clip = {
  asset_id: "a",
  offset: 10,
  trim_start: 2,
  trim_end: 8,
  gain: 1,
  fade_in: 1,
  fade_out: 1,
};

describe("zoom and grid", () => {
  it("clamps and steps zoom", () => {
    expect(clampZoom(1)).toBe(4);
    expect(clampZoom(1000)).toBe(400);
    expect(stepZoom(40, 1)).toBe(56);
    expect(stepZoom(40, -1)).toBeCloseTo(28.57, 2);
  });
  it("picks readable grid spacing", () => {
    expect(gridStep(40)).toBe(2);
    expect(gridStep(400)).toBe(0.25);
    expect(gridStep(4)).toBe(30);
  });
  it("marks major ticks on the grid", () => {
    const ticks = rulerTicks(40, 4);
    expect(ticks.filter((t) => t.major).map((t) => t.time)).toEqual([0, 2, 4]);
    expect(ticks).toHaveLength(9);
  });
  it("formats timecode with precision that follows zoom", () => {
    expect(formatTimecode(75)).toBe("1:15");
    expect(formatTimecode(75.5, 0.5)).toBe("1:15.5");
    expect(formatTimecode(5.25, 0.1)).toBe("0:05.25");
  });
});

describe("snapping", () => {
  it("prefers nearby targets over the grid", () => {
    expect(snapTime(4.93, { grid: 1, targets: [4.9], tolerance: 0.1 })).toBe(
      4.9,
    );
    expect(snapTime(4.93, { grid: 1, tolerance: 0.1 })).toBe(5);
    expect(snapTime(4.5, { grid: 1, tolerance: 0.1 })).toBe(4.5);
    expect(snapTime(4.5, { tolerance: 0.1 })).toBe(4.5);
  });
  it("collects edges of other clips", () => {
    expect(clipEdges([clip, { ...clip, offset: 0 }], 0)).toEqual([0, 6]);
  });
});

describe("clip edits", () => {
  it("moves within the timeline", () => {
    expect(moveClip(clip, -5).offset).toBe(0);
    expect(moveClip(clip, 3599).offset).toBe(3594);
  });
  it("trims the start without moving the source end", () => {
    const trimmed = trimClipStart(clip, 11.5);
    expect(trimmed).toMatchObject({
      offset: 11.5,
      trim_start: 3.5,
      trim_end: 8,
    });
    // Cannot reveal audio before the source start.
    expect(trimClipStart(clip, 0)).toMatchObject({ offset: 8, trim_start: 0 });
    // Cannot cross the end.
    expect(
      trimClipStart(clip, 100).trim_end - trimClipStart(clip, 100).trim_start,
    ).toBeCloseTo(MIN_CLIP);
  });
  it("trims the end within the source length and shrinks fades", () => {
    expect(trimClipEnd(clip, 30, 9).trim_end).toBe(9);
    const short = trimClipEnd(clip, 10.5, 9);
    expect(short.trim_end).toBe(2.5);
    expect(short.fade_in).toBe(0.5);
  });
  it("keeps fades inside the clip", () => {
    expect(setFade(clip, "fade_in", 10).fade_in).toBe(5);
    expect(setFade(clip, "fade_out", -2).fade_out).toBe(0);
  });
  it("converts gain to decibels", () => {
    expect(gainToDb(1)).toBe(0);
    expect(gainToDb(2)).toBeCloseTo(6.02, 2);
    expect(gainToDb(0)).toBe(-Infinity);
  });
});
