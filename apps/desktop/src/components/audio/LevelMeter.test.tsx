// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { LevelMeter, framePeak, meterFill, peakToDb } from "./LevelMeter";

afterEach(cleanup);

it("converts peaks to dBFS with a floor", () => {
  expect(peakToDb(1)).toBe(0);
  expect(peakToDb(0.5)).toBeCloseTo(-6.02, 2);
  expect(peakToDb(0)).toBe(-60);
  expect(peakToDb(Number.NaN)).toBe(-60);
});

it("maps decibels onto the meter scale", () => {
  expect(meterFill(0)).toBe(1);
  expect(meterFill(-20)).toBe(0.5);
  expect(meterFill(-60)).toBe(0);
  expect(meterFill(-90)).toBe(0);
  expect(meterFill(6)).toBe(1);
});

it("finds the frame peak", () => {
  expect(framePeak(new Float32Array([0.1, -0.7, 0.3]))).toBeCloseTo(0.7);
});

it("reports the held level and flags clipping", () => {
  render(
    <LevelMeter
      label="Output level"
      levels={[-12, -18]}
      holds={[-3.25, -9]}
      clipped
    />,
  );
  const meter = screen.getByRole("meter", { name: "Output level" });
  expect(meter.getAttribute("aria-valuetext")).toBe("-3.3 dBFS");
  expect(meter.querySelector(".clipped")).toBeTruthy();
  expect(meter.querySelectorAll(".meter-bar")).toHaveLength(2);
});
