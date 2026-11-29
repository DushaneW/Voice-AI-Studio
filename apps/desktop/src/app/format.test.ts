import { expect, it } from "vitest";
import { formatBytes, formatDuration, formatRelative } from "./format";

it("formats durations as clock time", () => {
  expect(formatDuration(0)).toBe("0:00");
  expect(formatDuration(75.4)).toBe("1:15");
  expect(formatDuration(3725)).toBe("1:02:05");
  expect(formatDuration(-1)).toBe("—");
  expect(formatDuration(Number.NaN)).toBe("—");
});

it("formats byte counts with binary units", () => {
  expect(formatBytes(512, "en")).toBe("512 B");
  expect(formatBytes(1536, "en")).toBe("1.5 KiB");
  expect(formatBytes(327_000_000, "en")).toBe("312 MiB");
  expect(formatBytes(-5)).toBe("—");
});

it("formats relative times in the interface language", () => {
  const now = Date.parse("2026-11-29T12:00:00Z");
  expect(formatRelative("2026-11-29T11:48:00Z", "en", now)).toBe(
    "12 minutes ago",
  );
  expect(formatRelative("2026-11-29T09:00:00Z", "pl", now)).toBe(
    "3 godziny temu",
  );
  expect(formatRelative("2026-11-29T11:59:50Z", "en", now)).toBe("now");
  expect(formatRelative("2026-11-28T12:00:00Z", "en", now)).toBe("yesterday");
  expect(formatRelative("2026-10-01T12:00:00Z", "en", now)).toBe("Oct 1, 2026");
  expect(formatRelative("not a date", "en", now)).toBe("—");
});
