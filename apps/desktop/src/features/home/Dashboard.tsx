import {
  Activity,
  Captions,
  Clock,
  FolderOpen,
  HardDrive,
  Layers,
  Mic,
  Plus,
  type LucideIcon,
} from "lucide-react";
import type {
  Asset,
  Diagnostics,
  Job,
  Project,
  Workspace,
} from "../../types/domain";
import type { Key } from "../../app/i18n";
import { formatBytes, formatDuration, formatRelative } from "../../app/format";

const ACTIVE: Job["state"][] = ["queued", "running"];

export function jobLabel(kind: Job["kind"]): Key {
  return kind === "transcribe"
    ? "transcription"
    : kind === "analyze"
      ? "analyze"
      : kind;
}

export function dashboardStats(
  projects: Project[],
  assets: Asset[],
  jobs: Job[],
) {
  return {
    projects: projects.length,
    audioSeconds: assets.reduce((sum, a) => sum + (a.duration || 0), 0),
    activeJobs: jobs.filter((j) => ACTIVE.includes(j.state)).length,
    failedJobs: jobs.filter((j) => j.state === "failed").length,
  };
}

export function Dashboard({
  projects,
  assets,
  jobs,
  report,
  ready,
  locale,
  t,
  onNavigate,
  onNewProject,
  onOpenJob,
}: {
  projects: Project[];
  assets: Asset[];
  jobs: Job[];
  report: Diagnostics | null;
  ready: boolean;
  locale: string;
  t: (key: Key) => string;
  onNavigate: (workspace: Workspace) => void;
  onNewProject: () => void;
  onOpenJob: (id: string) => void;
}) {
  const stats = dashboardStats(projects, assets, jobs);
  const recent = [...jobs]
    .sort((a, b) => b.created.localeCompare(a.created))
    .slice(0, 5);
  const free = report?.storage_free;
  const total = report?.storage_total;
  const tiles: {
    icon: LucideIcon;
    label: Key;
    value: string;
    hint?: string;
    target: Workspace;
  }[] = [
    {
      icon: FolderOpen,
      label: "projects",
      value: ready ? String(stats.projects) : "-",
      target: "projects",
    },
    {
      icon: Clock,
      label: "audioLibrary",
      value: ready ? formatDuration(stats.audioSeconds) : "-",
      hint: ready ? `${assets.length} ${t("assets")}` : undefined,
      target: "media",
    },
    {
      icon: Activity,
      label: "activeJobs",
      value: ready ? String(stats.activeJobs) : "-",
      hint:
        ready && stats.failedJobs
          ? `${stats.failedJobs} ${t("failed").toLowerCase()}`
          : undefined,
      target: "jobs",
    },
    {
      icon: HardDrive,
      label: "storageFree",
      value: free != null ? formatBytes(free, locale) : "-",
      hint:
        free != null && total
          ? `${Math.round((free / total) * 100)}% ${t("ofDisk")}`
          : undefined,
      target: "settings",
    },
  ];
  const actions: { icon: LucideIcon; label: Key; target?: Workspace }[] = [
    { icon: Plus, label: "newProject" },
    { icon: Mic, label: "tts", target: "tts" },
    { icon: Captions, label: "transcription", target: "transcription" },
    { icon: Layers, label: "timeline", target: "timeline" },
  ];
  return (
    <section className="dashboard" aria-label={t("overview")}>
      <div className="stat-grid">
        {tiles.map(({ icon: Icon, label, value, hint, target }) => (
          <button
            key={label}
            className="stat-tile"
            onClick={() => onNavigate(target)}
          >
            <span className="stat-icon">
              <Icon size={16} />
            </span>
            <span className="stat-label">{t(label)}</span>
            <strong>{value}</strong>
            {hint && <small>{hint}</small>}
          </button>
        ))}
      </div>
      <div className="dashboard-columns">
        <div className="panel">
          <h2>{t("quickActions")}</h2>
          <div className="quick-actions">
            {actions.map(({ icon: Icon, label, target }) => (
              <button
                key={label}
                disabled={!target && !ready}
                onClick={() => (target ? onNavigate(target) : onNewProject())}
              >
                <Icon size={18} />
                {t(label)}
              </button>
            ))}
          </div>
        </div>
        <div className="panel">
          <h2>{t("recentActivity")}</h2>
          {recent.length ? (
            <ul className="activity-list">
              {recent.map((job) => (
                <li key={job.id}>
                  <button onClick={() => onOpenJob(job.id)}>
                    <span className="badge" data-state={job.state}>
                      {t(job.state)}
                    </span>
                    <span className="activity-name">
                      {t(jobLabel(job.kind))}
                    </span>
                    {job.state === "running" && job.progress != null && (
                      <span className="activity-progress">
                        {Math.round(job.progress * 100)}%
                      </span>
                    )}
                    <small>{formatRelative(job.created, locale)}</small>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p>{t("noJobs")}</p>
          )}
        </div>
      </div>
    </section>
  );
}
