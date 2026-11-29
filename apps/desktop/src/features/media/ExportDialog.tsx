import { useEffect, useRef, useState } from "react";
import { Check, Download } from "lucide-react";
import { Modal } from "../../components/dialogs/Modal";
import { request, saveExport, saveExports } from "../../services/runtime";
import type { Asset, Job } from "../../types/domain";
import type { Key } from "../../app/i18n";
import { formatBytes, formatDuration } from "../../app/format";

export interface ExportPreset {
  format: string;
  bitrate: number | null;
  sample_rate: number | null;
  channels: number | null;
  loudness_target: number | null;
}
interface Catalog {
  presets: Record<string, ExportPreset>;
  formats: string[];
  bitrates: number[];
}
type Settings = Omit<ExportPreset, "bitrate"> & { bitrate: number | null };
type EncodeJob = Job & {
  result: { file_name: string; bytes: number; extension: string } | null;
};

const PRESET_LABELS: Record<string, Key> = {
  podcast: "presetPodcast",
  podcast_mono: "presetPodcastMono",
  video: "presetVideo",
  audiobook_acx: "presetAudiobook",
  broadcast: "presetBroadcast",
  archive: "presetArchive",
};
const LOSSLESS = new Set(["wav", "flac"]);
const ACTIVE = new Set(["queued", "running"]);

/** One-line summary such as "MP3 · 128 kbps · 44.1 kHz · −16 LUFS". */
export function describePreset(preset: ExportPreset): string {
  return [
    preset.format.toUpperCase(),
    preset.bitrate ? `${preset.bitrate} kbps` : null,
    preset.sample_rate ? `${preset.sample_rate / 1000} kHz` : null,
    preset.channels === 1 ? "mono" : preset.channels === 2 ? "stereo" : null,
    preset.loudness_target != null ? `${preset.loudness_target} LUFS` : null,
  ]
    .filter(Boolean)
    .join(" · ")
    .replace(/-/g, "−");
}

export function ExportDialog({
  assets,
  initial,
  t,
  locale,
  onClose,
  onError,
  onSaved,
}: {
  assets: Asset[];
  initial: string[];
  t: (key: Key) => string;
  locale: string;
  onClose: () => void;
  onError: (error: string) => void;
  onSaved: (count: number) => void;
}) {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [preset, setPreset] = useState("podcast");
  const [custom, setCustom] = useState<Settings | null>(null);
  const [selected, setSelected] = useState<string[]>(initial);
  const [jobs, setJobs] = useState<EncodeJob[]>([]);
  const [busy, setBusy] = useState(false);
  const live = useRef(true);

  useEffect(() => {
    live.current = true;
    request<Catalog>("GET", "/v1/export-presets")
      .then((value) => live.current && setCatalog(value))
      .catch((error) => onError(String(error)));
    return () => {
      live.current = false;
    };
  }, []);

  const ids = jobs.map((job) => job.id).join(",");
  const running = jobs.some((job) => ACTIVE.has(job.state));
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(async () => {
      try {
        const all = await request<EncodeJob[]>("GET", "/v1/jobs");
        if (live.current)
          setJobs((current) =>
            current.map((job) => all.find((item) => item.id === job.id) ?? job),
          );
      } catch (error) {
        onError(String(error));
      }
    }, 500);
    return () => clearInterval(timer);
  }, [ids, running]);

  const settings: Settings | null =
    custom ?? (catalog ? catalog.presets[preset] : null);

  async function start() {
    if (!settings || !selected.length) return;
    setBusy(true);
    try {
      const created = await request<EncodeJob[]>("POST", "/v1/exports", {
        asset_ids: selected,
        ...(custom ? { ...custom } : { preset }),
      });
      setJobs(created);
    } catch (error) {
      onError(String(error));
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    const done = jobs.filter((job) => job.state === "completed" && job.result);
    if (!done.length) return;
    setBusy(true);
    try {
      const count =
        done.length === 1
          ? (await saveExport(done[0].id, done[0].result!.file_name))
            ? 1
            : 0
          : await saveExports(
              done.map((job) => ({
                jobId: job.id,
                fileName: job.result!.file_name,
              })),
            );
      if (count) {
        onSaved(count);
        onClose();
      }
    } catch (error) {
      onError(String(error));
    } finally {
      setBusy(false);
    }
  }

  const completed = jobs.filter((job) => job.state === "completed");
  const failed = jobs.filter((job) =>
    ["failed", "cancelled", "interrupted"].includes(job.state),
  );
  const update = (patch: Partial<Settings>) =>
    setCustom({ ...(settings as Settings), ...patch });

  return (
    <Modal title={t("exportAudio")} closeLabel={t("close")} onClose={onClose}>
      {!jobs.length ? (
        <>
          <div
            className="preset-grid"
            role="radiogroup"
            aria-label={t("exportPreset")}
          >
            {catalog &&
              Object.entries(catalog.presets).map(([id, value]) => (
                <button
                  key={id}
                  role="radio"
                  aria-checked={!custom && preset === id}
                  className="preset-card"
                  onClick={() => {
                    setPreset(id);
                    setCustom(null);
                  }}
                >
                  <strong>{t(PRESET_LABELS[id] ?? "exportCustom")}</strong>
                  <small>{describePreset(value)}</small>
                </button>
              ))}
          </div>
          {catalog && settings && (
            <details className="export-advanced" open={!!custom}>
              <summary>{t("exportCustom")}</summary>
              <div className="clip-fields">
                <label>
                  {t("exportFormat")}
                  <select
                    value={settings.format}
                    onChange={(e) =>
                      update({
                        format: e.target.value,
                        bitrate: LOSSLESS.has(e.target.value)
                          ? null
                          : (settings.bitrate ?? 192),
                      })
                    }
                  >
                    {catalog.formats.map((format) => (
                      <option key={format} value={format}>
                        {format.toUpperCase()}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {t("exportBitrate")}
                  <select
                    value={settings.bitrate ?? ""}
                    disabled={LOSSLESS.has(settings.format)}
                    onChange={(e) =>
                      update({ bitrate: Number(e.target.value) })
                    }
                  >
                    {LOSSLESS.has(settings.format) && (
                      <option value="">{t("lossless")}</option>
                    )}
                    {catalog.bitrates.map((rate) => (
                      <option key={rate} value={rate}>
                        {rate} kbps
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {t("sampleRate")}
                  <select
                    value={settings.sample_rate ?? ""}
                    onChange={(e) =>
                      update({
                        sample_rate: e.target.value
                          ? Number(e.target.value)
                          : null,
                      })
                    }
                  >
                    <option value="">{t("keepOriginal")}</option>
                    {[22050, 24000, 44100, 48000].map((rate) => (
                      <option key={rate} value={rate}>
                        {rate / 1000} kHz
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {t("channels")}
                  <select
                    value={settings.channels ?? ""}
                    onChange={(e) =>
                      update({
                        channels: e.target.value
                          ? Number(e.target.value)
                          : null,
                      })
                    }
                  >
                    <option value="">{t("keepOriginal")}</option>
                    <option value={1}>Mono</option>
                    <option value={2}>Stereo</option>
                  </select>
                </label>
                <label>
                  {t("loudnessTarget")}
                  <select
                    value={settings.loudness_target ?? ""}
                    onChange={(e) =>
                      update({
                        loudness_target: e.target.value
                          ? Number(e.target.value)
                          : null,
                      })
                    }
                  >
                    <option value="">{t("loudnessOff")}</option>
                    {[-14, -16, -19, -23].map((value) => (
                      <option key={value} value={value}>
                        {String(value).replace("-", "−")} LUFS
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </details>
          )}
          <fieldset className="export-assets">
            <legend>
              {t("exportFiles")} ({selected.length})
            </legend>
            {assets.map((asset) => (
              <label key={asset.id}>
                <input
                  type="checkbox"
                  checked={selected.includes(asset.id)}
                  onChange={(e) =>
                    setSelected(
                      e.target.checked
                        ? [...selected, asset.id]
                        : selected.filter((id) => id !== asset.id),
                    )
                  }
                />
                <span>{asset.name}</span>
                <small>{formatDuration(asset.duration)}</small>
              </label>
            ))}
          </fieldset>
          <div className="dialog-actions">
            <button type="button" onClick={onClose}>
              {t("cancel")}
            </button>
            <button
              className="primary"
              disabled={
                busy || !settings || !selected.length || selected.length > 100
              }
              onClick={() => void start()}
            >
              {t("startExport")}
            </button>
          </div>
        </>
      ) : (
        <>
          <ul className="export-progress">
            {jobs.map((job) => {
              const asset = assets.find((item) => item.id === job.asset_id);
              return (
                <li key={job.id}>
                  <span>{asset?.name ?? job.id}</span>
                  {job.state === "completed" ? (
                    <span className="badge" data-state="completed">
                      <Check size={11} />
                      {job.result ? formatBytes(job.result.bytes, locale) : ""}
                    </span>
                  ) : ACTIVE.has(job.state) ? (
                    <progress
                      max={1}
                      value={job.progress ?? undefined}
                      aria-label={asset?.name}
                    />
                  ) : (
                    <span className="badge" data-state={job.state}>
                      {t(job.state)}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
          <p role="status">
            {completed.length} / {jobs.length} · {t("completed").toLowerCase()}
            {failed.length
              ? ` · ${failed.length} ${t("failed").toLowerCase()}`
              : ""}
          </p>
          <div className="dialog-actions">
            <button type="button" onClick={onClose}>
              {t("close")}
            </button>
            <button
              className="primary"
              disabled={busy || running || !completed.length}
              onClick={() => void save()}
            >
              <Download size={15} />
              {completed.length > 1 ? t("saveAllToFolder") : t("saveFile")}
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}
