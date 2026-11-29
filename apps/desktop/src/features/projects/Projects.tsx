import { useState, type CSSProperties } from "react";
import {
  Clock,
  Copy,
  FolderOpen,
  Info,
  MoreHorizontal,
  Music,
  Pencil,
  ShieldCheck,
  Star,
  Trash2,
  Wrench,
} from "lucide-react";
import { Menu } from "../../components/menu/Menu";
import { formatDuration, formatRelative } from "../../app/format";
import type { Project } from "../../types/domain";
import type { Key } from "../../app/i18n";
export function Projects({
  items,
  recentIds = [],
  onOpen,
  onEdit,
  onDelete,
  onFavorite,
  onDuplicate,
  onValidate,
  onRepair,
  onMetadata,
  busy = false,
  locale = "en",
  t,
}: {
  items: Project[];
  recentIds?: string[];
  onOpen: (p: Project) => void;
  onEdit: (p: Project) => void;
  onDelete: (p: Project) => void;
  onFavorite: (p: Project) => void;
  busy?: boolean;
  onMetadata?: (p: Project) => void;
  onRepair?: (p: Project) => void;
  onValidate?: (p: Project) => void;
  onDuplicate?: (p: Project) => void;
  locale?: string;
  t: (k: Key) => string;
}) {
  const [recentOnly, setRecentOnly] = useState(false);
  const [query, setQuery] = useState("");
  const [favorites, setFavorites] = useState(false);
  const [sort, setSort] = useState("recent");
  const shown = items
    .filter(
      (p) =>
        p.name.toLowerCase().includes(query.toLowerCase()) &&
        (!favorites || p.favorite) &&
        (!recentOnly || recentIds.includes(p.id)),
    )
    .sort((a, b) =>
      recentOnly
        ? recentIds.indexOf(a.id) - recentIds.indexOf(b.id)
        : sort === "name"
          ? a.name.localeCompare(b.name)
          : b.modified.localeCompare(a.modified),
    );
  return (
    <>
      <div className="toolbar">
        <label>
          <input
            type="checkbox"
            checked={recentOnly}
            onChange={(e) => setRecentOnly(e.target.checked)}
          />
          {t("recentProjects")}
        </label>
        <input
          aria-label={t("search")}
          placeholder={t("search")}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          aria-label={t("modified")}
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option value="recent">{t("sortRecent")}</option>
          <option value="name">{t("sortName")}</option>
        </select>
        <label>
          <input
            type="checkbox"
            checked={favorites}
            onChange={(e) => setFavorites(e.target.checked)}
          />
          {t("favoritesOnly")}
        </label>
      </div>
      {!shown.length ? (
        <div className="empty">
          <FolderOpen size={32} />
          <h2>{t("emptyProjects")}</h2>
          <p>{t("emptyProjectsDetail")}</p>
        </div>
      ) : (
        <div className="project-grid">
          {shown.map((p) => (
            <article key={p.id} className="project-card">
              <button className="project-open" onClick={() => onOpen(p)}>
                <span
                  className="project-avatar"
                  style={{ "--hue": hue(p.id) } as CSSProperties}
                  aria-hidden="true"
                >
                  {initials(p.name)}
                </span>
                <h2>{p.name}</h2>
                <span className="project-meta">
                  <span>
                    <Music size={12} /> {p.asset_count} {t("assets")}
                  </span>
                  <span>
                    <Clock size={12} /> {formatDuration(p.duration)}
                  </span>
                </span>
                <MiniWave seed={p.id} />
                <small title={new Date(p.modified).toLocaleString(locale)}>
                  {formatRelative(p.modified, locale)}
                </small>
              </button>
              <div className="project-actions">
                <button
                  className="icon-button"
                  aria-label={t("favorite")}
                  aria-pressed={!!p.favorite}
                  title={t("favorite")}
                  onClick={() => onFavorite(p)}
                >
                  <Star size={15} fill={p.favorite ? "currentColor" : "none"} />
                </button>
                <Menu
                  label={t("moreActions")}
                  trigger={<MoreHorizontal size={16} />}
                  items={[
                    {
                      id: "rename",
                      label: t("rename"),
                      icon: <Pencil size={14} />,
                      onSelect: () => onEdit(p),
                    },
                    {
                      id: "metadata",
                      label: t("projectMetadata"),
                      icon: <Info size={14} />,
                      onSelect: () => onMetadata?.(p),
                    },
                    {
                      id: "duplicate",
                      label: t("duplicate_project"),
                      icon: <Copy size={14} />,
                      disabled: busy,
                      onSelect: () => onDuplicate?.(p),
                    },
                    {
                      id: "validate",
                      label: t("validate_project"),
                      icon: <ShieldCheck size={14} />,
                      disabled: busy,
                      onSelect: () => onValidate?.(p),
                    },
                    {
                      id: "repair",
                      label: t("plan_repair"),
                      icon: <Wrench size={14} />,
                      disabled: busy,
                      onSelect: () => onRepair?.(p),
                    },
                    {
                      id: "remove",
                      label: t("remove"),
                      icon: <Trash2 size={14} />,
                      tone: "danger",
                      onSelect: () => onDelete(p),
                    },
                  ]}
                />
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}

/** Stable 0–359 hue per project so each card keeps its colour. */
function hash(value: string) {
  let h = 2166136261;
  for (const char of value) h = Math.imul(h ^ char.charCodeAt(0), 16777619);
  return h >>> 0;
}
export function hue(id: string) {
  return hash(id) % 360;
}
export function initials(name: string) {
  const words = name
    .trim()
    .split(/\s+/)
    .filter((w) => /\p{L}|\p{N}/u.test(w));
  const letters = words
    .slice(0, 2)
    .map((w) => [...w].find((c) => /\p{L}|\p{N}/u.test(c)));
  return (letters.join("") || "?").toUpperCase();
}
/** Decorative, deterministic bar pattern; not real audio peaks. */
function MiniWave({ seed }: { seed: string }) {
  let state = hash(seed) || 1;
  const bars = Array.from({ length: 36 }, () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return 0.25 + ((state >>> 0) % 1000) / 1333;
  });
  return (
    <span className="mini-wave" aria-hidden="true">
      {bars.map((value, index) => (
        <i key={index} style={{ height: `${Math.round(value * 100)}%` }} />
      ))}
    </span>
  );
}
