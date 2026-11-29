import {
  type CSSProperties,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent,
} from "react";
import { Lock } from "lucide-react";
import type { Asset } from "../../types/domain";
import type { Key } from "../../app/i18n";
import type { EditableClip } from "./edit";
import {
  clampZoom,
  clipEdges,
  clipLength,
  formatTimecode,
  gainToDb,
  gridStep,
  moveClip,
  rulerTicks,
  setFade,
  snapTime,
  trimClipEnd,
  trimClipStart,
} from "./arrange";

export const LANE_HEIGHT = 64;
const SNAP_PX = 8;

export interface ArrangeTrack {
  id: string;
  name: string;
  muted: boolean;
  solo: boolean;
  locked: boolean;
  visible: boolean;
}
export interface Marker {
  id: string;
  time: number;
  label: string;
}
type Mode = "move" | "start" | "end" | "fade_in" | "fade_out";
interface Drag {
  index: number;
  mode: Mode;
  x: number;
  y: number;
  original: EditableClip;
  preview: EditableClip;
  moved: boolean;
}

export function ArrangeView({
  tracks,
  clips,
  assets,
  markers,
  cursor,
  zoom,
  snap,
  selected,
  disabled,
  t,
  onSelect,
  onClipChange,
  onSeek,
  onZoom,
  onTrackChange,
  onMarkerSeek,
  fitRequest = 0,
}: {
  tracks: ArrangeTrack[];
  clips: EditableClip[];
  assets: Asset[];
  markers: Marker[];
  cursor: number;
  zoom: number;
  snap: boolean;
  selected: number | null;
  disabled: boolean;
  t: (key: Key) => string;
  onSelect: (index: number | null) => void;
  onClipChange: (index: number, clip: EditableClip) => void;
  onSeek: (time: number) => void;
  onZoom: (zoom: number) => void;
  onTrackChange: (id: string, patch: Partial<ArrangeTrack>) => void;
  onMarkerSeek: (marker: Marker) => void;
  /** Increment to fit the whole arrangement into the visible width. */
  fitRequest?: number;
}) {
  const [drag, setDrag] = useState<Drag | null>(null);
  const lanes = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const visible = tracks.filter((track) => track.visible);
  const shown = clips.map((clip, index) =>
    drag?.index === index ? drag.preview : clip,
  );
  const end = Math.max(
    10,
    cursor,
    ...shown.map((clip) => clip.offset + clipLength(clip)),
    ...markers.map((marker) => marker.time),
  );
  const width = (end + Math.max(10, 200 / zoom)) * zoom;
  const contentEnd = Math.max(
    1,
    ...clips.map((clip) => clip.offset + clipLength(clip)),
    ...markers.map((marker) => marker.time),
  );
  useEffect(() => {
    if (!fitRequest || !scroller.current) return;
    const available = scroller.current.clientWidth - 24;
    if (available > 0) {
      onZoom(clampZoom(available / contentEnd));
      scroller.current.scrollLeft = 0;
    }
    // Only a new request should refit; zoom changes must not loop.
  }, [fitRequest]);
  const step = gridStep(zoom);
  const ticks = rulerTicks(zoom, width / zoom);
  const tolerance = SNAP_PX / zoom;
  const trackOf = (clip: EditableClip) =>
    tracks.find((track) => track.id === (clip.track_id ?? "main"));
  const assetOf = (clip: EditableClip) =>
    assets.find((asset) => asset.id === clip.asset_id);

  function snapped(time: number, exclude?: number) {
    if (!snap) return time;
    return snapTime(time, {
      grid: step / 4,
      targets: [
        0,
        cursor,
        ...clipEdges(clips, exclude),
        ...markers.map((marker) => marker.time),
      ],
      tolerance,
    });
  }

  function trackAt(clientY: number, fallback: string) {
    const box = lanes.current?.getBoundingClientRect();
    if (!box) return fallback;
    const row = Math.floor((clientY - box.top) / LANE_HEIGHT);
    const track = visible[Math.min(visible.length - 1, Math.max(0, row))];
    return track && !track.locked ? track.id : fallback;
  }

  function begin(
    event: ReactPointerEvent<HTMLElement>,
    index: number,
    mode: Mode,
  ) {
    if (disabled || event.button !== 0 || trackOf(clips[index])?.locked) return;
    event.stopPropagation();
    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    onSelect(index);
    setDrag({
      index,
      mode,
      x: event.clientX,
      y: event.clientY,
      original: clips[index],
      preview: clips[index],
      moved: false,
    });
  }

  function move(event: ReactPointerEvent<HTMLElement>) {
    if (!drag) return;
    const delta = (event.clientX - drag.x) / zoom;
    const clip = drag.original;
    const length = clipLength(clip);
    let preview: EditableClip;
    if (drag.mode === "move") {
      let offset = clip.offset + delta;
      const startSnap = snapped(offset, drag.index);
      const endSnap = snapped(offset + length, drag.index) - length;
      offset =
        Math.abs(startSnap - offset) <= Math.abs(endSnap - offset)
          ? startSnap
          : endSnap;
      preview = {
        ...moveClip(clip, offset),
        track_id: trackAt(event.clientY, clip.track_id ?? "main"),
      };
    } else if (drag.mode === "start") {
      preview = trimClipStart(clip, snapped(clip.offset + delta, drag.index));
    } else if (drag.mode === "end") {
      preview = trimClipEnd(
        clip,
        snapped(clip.offset + length + delta, drag.index),
        assetOf(clip)?.duration ?? clip.trim_end,
      );
    } else if (drag.mode === "fade_in") {
      preview = setFade(clip, "fade_in", clip.fade_in + delta);
    } else {
      preview = setFade(clip, "fade_out", clip.fade_out - delta);
    }
    const moved =
      drag.moved ||
      Math.abs(event.clientX - drag.x) > 2 ||
      Math.abs(event.clientY - drag.y) > 2;
    setDrag({ ...drag, preview, moved });
  }

  function finish() {
    if (drag?.moved) onClipChange(drag.index, drag.preview);
    setDrag(null);
  }

  function nudge(event: KeyboardEvent<HTMLDivElement>, index: number) {
    const clip = clips[index];
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect(index);
      return;
    }
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    if (disabled || trackOf(clip)?.locked) return;
    event.preventDefault();
    const direction = event.key === "ArrowLeft" ? -1 : 1;
    const amount = event.shiftKey ? step : step / 4;
    onSelect(index);
    onClipChange(index, moveClip(clip, clip.offset + direction * amount));
  }

  function seekFrom(event: ReactPointerEvent<HTMLElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    onSeek(Math.max(0, snapped((event.clientX - box.left) / zoom)));
  }

  function wheel(event: WheelEvent<HTMLDivElement>) {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    onZoom(clampZoom(zoom * (event.deltaY < 0 ? 1.15 : 1 / 1.15)));
  }

  return (
    <div className="arrange" aria-label={t("arrangeView")}>
      <div className="arrange-heads">
        <div className="arrange-corner">
          <span className="arrange-time">
            {formatTimecode(cursor, step / 4)}
          </span>
        </div>
        {visible.map((track) => (
          <div
            key={track.id}
            className="track-head"
            style={{ height: LANE_HEIGHT }}
          >
            <span className="track-name" title={track.name}>
              {track.locked && <Lock size={11} />}
              {track.name}
            </span>
            <span className="track-toggles">
              <button
                className="toggle-mute"
                aria-label={`${t("muted")}: ${track.name}`}
                aria-pressed={track.muted}
                title={t("muted")}
                disabled={disabled}
                onClick={() => onTrackChange(track.id, { muted: !track.muted })}
              >
                M
              </button>
              <button
                className="toggle-solo"
                aria-label={`${t("solo")}: ${track.name}`}
                aria-pressed={track.solo}
                title={t("solo")}
                disabled={disabled}
                onClick={() => onTrackChange(track.id, { solo: !track.solo })}
              >
                S
              </button>
            </span>
          </div>
        ))}
      </div>
      <div className="arrange-scroll" ref={scroller} onWheel={wheel}>
        <div
          className="arrange-canvas"
          style={{ width, "--grid": `${step * zoom}px` } as CSSProperties}
        >
          <div
            className="arrange-ruler"
            role="slider"
            tabIndex={0}
            aria-label={t("editCursor")}
            aria-valuemin={0}
            aria-valuemax={end}
            aria-valuenow={cursor}
            aria-valuetext={formatTimecode(cursor, step / 4)}
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture?.(event.pointerId);
              seekFrom(event);
            }}
            onPointerMove={(event) => {
              if (event.buttons & 1) seekFrom(event);
            }}
            onKeyDown={(event) => {
              if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
                event.preventDefault();
                const amount = event.shiftKey ? step : step / 4;
                onSeek(
                  Math.max(
                    0,
                    cursor + (event.key === "ArrowLeft" ? -amount : amount),
                  ),
                );
              } else if (event.key === "Home") {
                event.preventDefault();
                onSeek(0);
              }
            }}
          >
            {ticks.map((tick) => (
              <span
                key={tick.time}
                className={tick.major ? "tick major" : "tick"}
                style={{ left: tick.time * zoom }}
              >
                {tick.major && formatTimecode(tick.time, step)}
              </span>
            ))}
          </div>
          {/* Marker flags sit over the ruler but outside the slider, so the
              slider contains no nested interactive elements. */}
          <div className="arrange-markers">
            {markers.map((marker) => (
              <button
                key={marker.id}
                className="marker-flag"
                style={{ left: marker.time * zoom }}
                title={marker.label || formatTimecode(marker.time, 0.1)}
                onPointerDown={(event) => event.stopPropagation()}
                onClick={() => onMarkerSeek(marker)}
              >
                {marker.label || "◆"}
              </button>
            ))}
          </div>
          <div
            className="arrange-lanes"
            ref={lanes}
            onPointerDown={(event) => {
              if (event.target === event.currentTarget) {
                onSelect(null);
                seekFrom(event);
              }
            }}
          >
            {visible.map((track) => (
              <div
                key={track.id}
                className={
                  "arrange-lane" +
                  (track.muted ? " muted" : "") +
                  (track.locked ? " locked" : "")
                }
                style={{ height: LANE_HEIGHT }}
                data-track={track.id}
              />
            ))}
            {shown.map((clip, index) => {
              const track = trackOf(clip);
              const row = visible.findIndex((item) => item.id === track?.id);
              if (row < 0) return null;
              const length = clipLength(clip);
              const name =
                assetOf(clip)?.name ?? `${t("addClip")} ${index + 1}`;
              const gain = gainToDb(clip.gain);
              return (
                <div
                  key={index}
                  role="button"
                  tabIndex={0}
                  aria-pressed={selected === index}
                  aria-label={`${name}, ${formatTimecode(clip.offset, 0.1)}–${formatTimecode(clip.offset + length, 0.1)}`}
                  className={
                    "arrange-clip" +
                    (selected === index ? " selected" : "") +
                    (drag?.index === index ? " dragging" : "") +
                    (track?.locked ? " locked" : "")
                  }
                  style={{
                    left: clip.offset * zoom,
                    width: Math.max(4, length * zoom),
                    top: row * LANE_HEIGHT + 4,
                    height: LANE_HEIGHT - 8,
                  }}
                  onPointerDown={(event) => begin(event, index, "move")}
                  onPointerMove={move}
                  onPointerUp={finish}
                  onPointerCancel={() => setDrag(null)}
                  onKeyDown={(event) => nudge(event, index)}
                  onClick={(event) => {
                    event.stopPropagation();
                    onSelect(index);
                  }}
                >
                  <svg
                    className="clip-fades"
                    preserveAspectRatio="none"
                    viewBox={`0 0 ${Math.max(length, 0.001)} 1`}
                    aria-hidden="true"
                  >
                    {clip.fade_in > 0 && (
                      <path d={`M0 0 L0 1 L${clip.fade_in} 0 Z`} />
                    )}
                    {clip.fade_out > 0 && (
                      <path
                        d={`M${length} 0 L${length} 1 L${length - clip.fade_out} 0 Z`}
                      />
                    )}
                  </svg>
                  <span className="clip-label">{name}</span>
                  {Math.abs(gain) > 0.05 && (
                    <span className="clip-gain">
                      {Number.isFinite(gain)
                        ? `${gain > 0 ? "+" : ""}${gain.toFixed(1)} dB`
                        : "−∞ dB"}
                    </span>
                  )}
                  {!track?.locked && !disabled && (
                    <>
                      <span
                        className="clip-handle start"
                        onPointerDown={(event) => begin(event, index, "start")}
                      />
                      <span
                        className="clip-handle end"
                        onPointerDown={(event) => begin(event, index, "end")}
                      />
                      <span
                        className="fade-handle in"
                        style={{ left: clip.fade_in * zoom }}
                        onPointerDown={(event) =>
                          begin(event, index, "fade_in")
                        }
                      />
                      <span
                        className="fade-handle out"
                        style={{ right: clip.fade_out * zoom }}
                        onPointerDown={(event) =>
                          begin(event, index, "fade_out")
                        }
                      />
                    </>
                  )}
                </div>
              );
            })}
            {markers.map((marker) => (
              <span
                key={marker.id}
                className="marker-line"
                style={{ left: marker.time * zoom }}
                aria-hidden="true"
              />
            ))}
          </div>
          <span
            className="playhead"
            style={{ left: cursor * zoom }}
            aria-hidden="true"
          />
        </div>
      </div>
    </div>
  );
}
