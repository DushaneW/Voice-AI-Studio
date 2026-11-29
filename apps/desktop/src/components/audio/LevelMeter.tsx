import type { CSSProperties } from "react";

export const METER_FLOOR = -60;

/** Linear sample peak → dBFS, clamped to the meter floor. */
export function peakToDb(peak: number): number {
  if (!(peak > 0)) return METER_FLOOR;
  return Math.max(METER_FLOOR, 20 * Math.log10(peak));
}

/** dBFS → 0–1 bar height on a scale that gives the top 20 dB more room. */
export function meterFill(db: number): number {
  const value = Math.min(0, Math.max(METER_FLOOR, db));
  if (value >= -20) return 0.5 + ((value + 20) / 20) * 0.5;
  return ((value - METER_FLOOR) / (-20 - METER_FLOOR)) * 0.5;
}

/** Highest absolute sample in an analyser frame. */
export function framePeak(samples: Float32Array): number {
  let peak = 0;
  for (const sample of samples) {
    const magnitude = Math.abs(sample);
    if (magnitude > peak) peak = magnitude;
  }
  return peak;
}

export function LevelMeter({
  levels,
  holds,
  clipped,
  label,
}: {
  /** Current peak per channel, dBFS. */
  levels: number[];
  /** Peak-hold per channel, dBFS. */
  holds: number[];
  clipped: boolean;
  label: string;
}) {
  const loudest = Math.max(...holds, METER_FLOOR);
  return (
    <div
      className="level-meter"
      role="meter"
      aria-label={label}
      aria-valuemin={METER_FLOOR}
      aria-valuemax={0}
      aria-valuenow={Math.round(loudest)}
      aria-valuetext={
        loudest <= METER_FLOOR ? "−∞ dBFS" : `${loudest.toFixed(1)} dBFS`
      }
    >
      {levels.map((level, channel) => (
        <span
          key={channel}
          className="meter-bar"
          style={
            {
              "--fill": meterFill(level),
              "--hold": meterFill(holds[channel] ?? METER_FLOOR),
            } as CSSProperties
          }
        />
      ))}
      <span className={"meter-readout" + (clipped ? " clipped" : "")}>
        {loudest <= METER_FLOOR ? "−∞" : loudest.toFixed(1)}
      </span>
    </div>
  );
}
