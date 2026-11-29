import { useEditorAction } from "../../app/commands/EditorCommands";
import { useUnsavedChanges } from "../../app/UnsavedChanges";
import { useEffect, useState } from "react";
import { request } from "../../services/runtime";
import type { Settings } from "../../types/domain";
import type { Key } from "../../app/i18n";
import type { Model } from "../models/Models";
import { autoCast, parseScript, speakers } from "./dialogue";
export interface Voice {
  id: string;
  language: string;
  source: string;
}
export function Speech({
  defaults,
  projectId,
  t,
  onQueued,
  onError,
  voicesOnly = false,
}: {
  defaults?: Settings;
  projectId: string;
  t: (k: Key) => string;
  onQueued: () => void;
  onError: (e: string) => void;
  voicesOnly?: boolean;
}) {
  const [voices, setVoices] = useState<Voice[]>([]);
  const [voice, setVoice] = useState("");
  const [text, setText] = useState("");
  const [speed, setSpeed] = useState(defaults?.tts_speed ?? 1);
  const [installed, setInstalled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<"single" | "dialogue">("single");
  const [blendVoice, setBlendVoice] = useState("");
  const [blendWeight, setBlendWeight] = useState(0.3);
  const [script, setScript] = useState("");
  const [cast, setCast] = useState<Record<string, string>>({});
  const [pause, setPause] = useState(0.4);
  const lines = parseScript(script, t("narrator"));
  const voiceIds = voices.map((v) => v.id);
  const castFor = autoCast(speakers(lines), voiceIds, cast);
  const scriptLength = lines.reduce((sum, line) => sum + line.text.length, 0);
  const scriptValid =
    lines.length > 0 &&
    lines.length <= 200 &&
    scriptLength <= 20000 &&
    lines.every((line) => line.text.length <= 5000 && castFor[line.speaker]);
  const clean = useUnsavedChanges(
    !voicesOnly && (text.length > 0 || script.length > 0),
    busy,
  );
  useEffect(() => {
    let alive = true;
    Promise.all([
      request<Voice[]>("GET", "/v1/voices"),
      request<Model[]>("GET", "/v1/models"),
    ])
      .then(([v, m]) => {
        if (alive) {
          setVoices(v);
          setVoice(
            v.some((voice) => voice.id === defaults?.tts_voice)
              ? defaults!.tts_voice!
              : (v[0]?.id ?? ""),
          );
          setInstalled(
            m.some((x) => x.id === "kokoro-v1" && x.state === "installed"),
          );
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  const languageOf = (id: string) =>
    voices.find((v) => v.id === id)?.language ?? "en-us";
  async function generate() {
    setBusy(true);
    try {
      if (mode === "dialogue") {
        await request("POST", "/v1/tts", {
          project_id: projectId,
          speed,
          language: languageOf(castFor[lines[0].speaker]),
          script: lines.map((line, index) => ({
            voice: castFor[line.speaker],
            text: line.text,
            pause: index === lines.length - 1 ? 0 : pause,
          })),
        });
        setScript("");
        clean();
        onQueued();
        return;
      }
      await request("POST", "/v1/tts", {
        project_id: projectId,
        text,
        voice,
        speed,
        language: languageOf(voice),
        ...(blendVoice && blendVoice !== voice
          ? { blend: { voice: blendVoice, weight: blendWeight } }
          : {}),
      });
      setText("");
      clean();
      onQueued();
    } catch (e) {
      onError(String(e));
    } finally {
      setBusy(false);
    }
  }
  useEditorAction(
    "generateActiveSpeech",
    "generateSpeech",
    installed &&
      !voicesOnly &&
      !!projectId &&
      (mode === "dialogue" ? scriptValid : !!text.trim() && !!voice) &&
      !busy,
    generate,
  );
  if (!installed)
    return (
      <div className="empty">
        <h3>{t("installSpeechModel")}</h3>
        <p>{t("modelInstallHint")}</p>
      </div>
    );
  if (voicesOnly)
    return (
      <div className="project-grid">
        {voices.map((v) => (
          <article className="panel" key={v.id}>
            <h3>{v.id}</h3>
            <p>
              {v.language} · {v.source}
            </p>
          </article>
        ))}
      </div>
    );
  const voiceOptions = voices.map((v) => (
    <option key={v.id} value={v.id}>
      {v.id} · {v.language}
    </option>
  ));
  return (
    <section className="panel">
      <div className="segmented" role="tablist" aria-label={t("speechMode")}>
        {(["single", "dialogue"] as const).map((value) => (
          <button
            key={value}
            role="tab"
            aria-selected={mode === value}
            onClick={() => setMode(value)}
          >
            {t(value === "single" ? "singleVoice" : "dialogueMode")}
          </button>
        ))}
      </div>
      {mode === "single" ? (
        <>
          <label>
            {t("speechText")}
            <textarea
              disabled={busy}
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={5000}
              rows={9}
            />
          </label>
          <div className="toolbar">
            <label>
              {t("voice")}
              <select
                disabled={busy}
                value={voice}
                onChange={(e) => setVoice(e.target.value)}
              >
                {voiceOptions}
              </select>
            </label>
            <label>
              {t("blendWith")}
              <select
                aria-label={t("blendWith")}
                disabled={busy}
                value={blendVoice}
                onChange={(e) => setBlendVoice(e.target.value)}
              >
                <option value="">{t("noBlend")}</option>
                {voices
                  .filter((v) => v.id !== voice)
                  .map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.id} · {v.language}
                    </option>
                  ))}
              </select>
            </label>
            {blendVoice && (
              <label>
                {t("blendAmount")} {Math.round(blendWeight * 100)}%
                <input
                  aria-label={t("blendAmount")}
                  disabled={busy}
                  type="range"
                  min=".05"
                  max=".95"
                  step=".05"
                  value={blendWeight}
                  onChange={(e) => setBlendWeight(Number(e.target.value))}
                />
              </label>
            )}
          </div>
        </>
      ) : (
        <>
          <label>
            {t("dialogueScript")}
            <textarea
              disabled={busy}
              value={script}
              placeholder={t("dialoguePlaceholder")}
              onChange={(e) => setScript(e.target.value)}
              rows={10}
            />
          </label>
          {lines.length > 0 && (
            <div className="cast-list" aria-label={t("cast")}>
              {speakers(lines).map((name) => (
                <label key={name}>
                  <span>
                    {name}
                    <small>
                      {lines.filter((line) => line.speaker === name).length}×
                    </small>
                  </span>
                  <select
                    aria-label={`${t("voice")}: ${name}`}
                    disabled={busy}
                    value={castFor[name] ?? ""}
                    onChange={(e) =>
                      setCast({ ...castFor, [name]: e.target.value })
                    }
                  >
                    {voiceOptions}
                  </select>
                </label>
              ))}
            </div>
          )}
          <div className="toolbar">
            <label>
              {t("pauseBetweenLines")} {pause.toFixed(1)} s
              <input
                aria-label={t("pauseBetweenLines")}
                disabled={busy}
                type="range"
                min="0"
                max="2"
                step=".1"
                value={pause}
                onChange={(e) => setPause(Number(e.target.value))}
              />
            </label>
          </div>
        </>
      )}
      <div className="toolbar">
        <label>
          {t("speed")} {speed.toFixed(1)}×{" "}
          <input
            disabled={busy}
            type="range"
            min=".5"
            max="2"
            step=".1"
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
          />
        </label>
        <button
          className="primary"
          disabled={
            !projectId ||
            busy ||
            (mode === "dialogue" ? !scriptValid : !text.trim() || !voice)
          }
          onClick={() => void generate()}
        >
          {t("generateSpeech")}
        </button>
      </div>
      {!projectId && <p>{t("selectProject")}</p>}
      <small>
        {mode === "dialogue"
          ? `${lines.length} / 200 · ${scriptLength} / 20000`
          : `${text.length} / 5000`}
      </small>
    </section>
  );
}
