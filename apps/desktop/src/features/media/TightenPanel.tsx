import { useState } from "react";
import type { Key } from "../../app/i18n";

export interface TightenOptions {
  threshold_db: number;
  min_silence: number;
  keep: number;
}
export const TIGHTEN_DEFAULTS: TightenOptions = {
  threshold_db: -45,
  min_silence: 0.8,
  keep: 0.3,
};

/** Options for shortening long pauses; the result is a new asset. */
export function TightenPanel({
  t,
  disabled,
  onSubmit,
  onCancel,
}: {
  t: (key: Key) => string;
  disabled: boolean;
  onSubmit: (options: TightenOptions) => void;
  onCancel: () => void;
}) {
  const [options, setOptions] = useState(TIGHTEN_DEFAULTS);
  const set = (key: keyof TightenOptions, value: number) =>
    setOptions((current) => {
      const next = { ...current, [key]: value };
      // A pause cannot be shortened to more than its minimum length.
      if (next.keep > next.min_silence) next.keep = next.min_silence;
      return next;
    });
  return (
    <div className="tighten-panel" role="group" aria-label={t("tightenPauses")}>
      <p>{t("tightenHint")}</p>
      <div className="toolbar">
        <label>
          {t("silenceThreshold")} {options.threshold_db} dBFS
          <input
            aria-label={t("silenceThreshold")}
            type="range"
            min="-70"
            max="-20"
            step="1"
            value={options.threshold_db}
            onChange={(e) => set("threshold_db", Number(e.target.value))}
          />
        </label>
        <label>
          {t("minimumPause")} {options.min_silence.toFixed(1)} s
          <input
            aria-label={t("minimumPause")}
            type="range"
            min="0.2"
            max="5"
            step="0.1"
            value={options.min_silence}
            onChange={(e) => set("min_silence", Number(e.target.value))}
          />
        </label>
        <label>
          {t("pauseToKeep")} {options.keep.toFixed(2)} s
          <input
            aria-label={t("pauseToKeep")}
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={options.keep}
            onChange={(e) => set("keep", Number(e.target.value))}
          />
        </label>
      </div>
      <div className="toolbar">
        <button onClick={onCancel}>{t("cancel")}</button>
        <button
          className="primary"
          disabled={disabled}
          onClick={() => onSubmit(options)}
        >
          {t("createTightenedCopy")}
        </button>
      </div>
    </div>
  );
}
