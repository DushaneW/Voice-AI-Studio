// In-memory stand-in for the local runtime, used only when the frontend runs in
// a plain browser with VITE_NEXUS_DEMO=1. It lets contributors work on the UI and
// take screenshots without building the Rust supervisor or the Python runtime.
// Nothing here is reachable from a packaged desktop build.
import type {
  Asset,
  Diagnostics,
  Job,
  Project,
  Settings,
} from "../types/domain";

const now = Date.now();
const ago = (minutes: number) => new Date(now - minutes * 60_000).toISOString();

const projects: Project[] = [
  {
    id: "p-podcast",
    name: "Weekly Podcast — Episode 42",
    modified: ago(12),
    favorite: 1,
    asset_count: 6,
    duration: 2843.4,
    schema_version: 1,
  },
  {
    id: "p-audiobook",
    name: "The Quiet Harbour (audiobook)",
    modified: ago(190),
    favorite: 0,
    asset_count: 14,
    duration: 9120.8,
    schema_version: 1,
  },
  {
    id: "p-ads",
    name: "Spring campaign voice-overs",
    modified: ago(60 * 26),
    favorite: 0,
    asset_count: 3,
    duration: 94.2,
    schema_version: 1,
  },
  {
    id: "p-interviews",
    name: "Field interviews",
    modified: ago(60 * 24 * 6),
    favorite: 1,
    asset_count: 9,
    duration: 4410,
    schema_version: 1,
  },
];

const assets: Asset[] = [
  ["intro.wav", 18.2],
  ["host-mic.wav", 1420.5],
  ["guest-mic.wav", 1398.1],
  ["outro-music.wav", 42],
  ["ad-read.wav", 31.6],
  ["room-tone.wav", 10],
].map(([name, duration], index) => ({
  id: "a-" + index,
  project_id: "p-podcast",
  name: name as string,
  duration: duration as number,
  sample_rate: 48000,
  channels: index === 3 ? 2 : 1,
  size: Math.round((duration as number) * 48000 * 2),
  sha256: (index + 1).toString(16).repeat(64).slice(0, 64),
}));

const jobs: Job[] = [
  {
    id: "j-1",
    kind: "transcribe",
    project_id: "p-podcast",
    asset_id: "a-1",
    state: "running",
    progress: 0.62,
    error: null,
    created: ago(2),
    result: null,
  },
  {
    id: "j-2",
    kind: "tts",
    project_id: "p-ads",
    asset_id: null,
    state: "queued",
    progress: null,
    error: null,
    created: ago(1),
    result: null,
  },
  {
    id: "j-3",
    kind: "analyze",
    project_id: "p-podcast",
    asset_id: "a-2",
    state: "completed",
    progress: 1,
    error: null,
    created: ago(40),
    result: { peaks: [], peak_dbfs: -1.2, rms_dbfs: -18.4 },
  },
  {
    id: "j-4",
    kind: "timeline",
    project_id: "p-audiobook",
    asset_id: null,
    state: "failed",
    progress: 0.3,
    error: "asset_missing",
    created: ago(300),
    result: null,
  },
];

let settings: Settings = {
  language: "en",
  workspace: "home",
  inspector: true,
  theme: "dark",
  recent_project_ids: ["p-podcast", "p-audiobook"],
  ...demoOverrides(globalThis.location?.search ?? ""),
};

/**
 * `?theme=light&accent=violet&page=settings&lang=pl&project=p-podcast` seeds the
 * demo so README screenshots can be reproduced from a URL.
 */
export function demoOverrides(search: string): Partial<Settings> {
  const query = new URLSearchParams(search);
  const value: Partial<Settings> = {};
  const theme = query.get("theme");
  if (theme === "dark" || theme === "light" || theme === "contrast")
    value.theme = theme;
  const accent = query.get("accent");
  if (accent && ["mint", "violet", "amber", "sky", "rose"].includes(accent))
    value.accent = accent as Settings["accent"];
  const lang = query.get("lang");
  if (lang === "en" || lang === "pl") value.language = lang;
  const page = query.get("page");
  if (page) value.workspace = page as Settings["workspace"];
  const project = query.get("project");
  if (project) value.last_project_id = project;
  return value;
}

const diagnostics: Diagnostics = {
  application_version: "0.1.0",
  python: "3.12.10",
  os: "Demo browser",
  cpu_logical: 16,
  storage_free: 412 * 1024 ** 3,
  storage_total: 1024 ** 4,
  ffmpeg_available: true,
  runtime: "demo",
  gpu: { state: "unavailable", reason: "demo" },
  database_schema: 1,
  packaged: false,
};

const models = [
  {
    id: "kokoro-v1",
    name: "Kokoro 82M",
    engine: "kokoro",
    provider: "hexgrad",
    revision: "v1.0",
    license: "Apache-2.0",
    size: 327_000_000,
    downloaded: 327_000_000,
    state: "installed",
    error: null,
    languages: ["en", "es", "fr", "it", "pt", "ja", "zh"],
    devices: ["cpu", "cuda"],
    files: [],
  },
  {
    id: "whisper-small",
    name: "Whisper small",
    engine: "whisper",
    provider: "openai",
    revision: "ct2",
    license: "MIT",
    size: 484_000_000,
    downloaded: 211_000_000,
    state: "paused",
    error: null,
    languages: ["multilingual"],
    devices: ["cpu", "cuda"],
    files: [],
  },
];

const track = (id: string, name: string, extra = {}) => ({
  id,
  name,
  volume: 1,
  pan: 0,
  muted: false,
  solo: false,
  locked: false,
  visible: true,
  ...extra,
});
const clip = (
  asset: number,
  track_id: string,
  offset: number,
  trim_start: number,
  trim_end: number,
  extra = {},
) => ({
  asset_id: "a-" + asset,
  track_id,
  offset,
  trim_start,
  trim_end,
  gain: 1,
  fade_in: 0,
  fade_out: 0,
  ...extra,
});
const documents: Record<string, { revision: number; content: unknown }> = {
  "p-podcast:timeline": {
    revision: 4,
    content: {
      sample_rate: 48000,
      channels: 2,
      loudness_target: -16,
      tracks: [
        track("main", "Host"),
        track("guest", "Guest", { pan: 0.2 }),
        track("music", "Music", { volume: 0.6 }),
        track("fx", "Ads", { muted: true }),
      ],
      clips: [
        clip(0, "music", 0, 0, 18.2, { fade_out: 3 }),
        clip(1, "main", 12, 0, 46, { fade_in: 0.5 }),
        clip(2, "guest", 30, 4, 52),
        clip(1, "main", 61, 60, 88),
        clip(4, "fx", 72, 0, 22, { gain: 0.7 }),
        clip(3, "music", 92, 0, 30, { fade_in: 2, fade_out: 6, gain: 0.8 }),
      ],
      markers: [
        { id: "m1", time: 12, label: "Intro" },
        { id: "m2", time: 61, label: "Interview" },
        { id: "m3", time: 92, label: "Outro" },
      ],
    },
  },
};

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export async function demoRequest<T>(
  method: string,
  path: string,
  body?: unknown,
): Promise<T> {
  await new Promise((resolve) => setTimeout(resolve, 40));
  const route = method + " " + path.split("?")[0];
  switch (route) {
    case "GET /health":
      return { status: "ok" } as T;
    case "GET /v1/projects":
      return clone(projects) as T;
    case "GET /v1/assets":
      return clone(assets) as T;
    case "GET /v1/jobs":
      return clone(jobs) as T;
    case "GET /v1/diagnostics":
      return clone(diagnostics) as T;
    case "GET /v1/settings":
      return clone(settings) as T;
    case "PUT /v1/settings":
      settings = { ...settings, ...(body as Settings) };
      return clone(settings) as T;
    case "GET /v1/models":
      return clone(models) as T;
    case "GET /v1/voices":
      return [
        { id: "af_heart", language: "en-us", source: "kokoro" },
        { id: "bm_george", language: "en-gb", source: "kokoro" },
      ] as T;
    case "GET /v1/engines":
      return [
        {
          id: "kokoro",
          name: "Kokoro",
          installed: true,
          operations: ["tts"],
          version: "0.9",
        },
        {
          id: "faster-whisper",
          name: "faster-whisper",
          installed: true,
          operations: ["transcribe"],
          version: "1.2.1",
        },
      ] as T;
    case "GET /v1/workflow-templates":
      return [
        {
          id: "transcribe-folder",
          name: "Transcribe recordings",
          description: "Analyse and transcribe every selected recording.",
          builtin: true,
          ready: true,
          definition: {
            input_kind: "audio",
            steps: [
              { kind: "analyze", options: {} },
              { kind: "transcribe", options: {} },
            ],
          },
          requirements: [
            {
              model_id: "whisper-small",
              model_installed: true,
              engine_installed: true,
            },
          ],
        },
      ] as T;
    case "POST /v1/workflows/search":
      return { items: [], next_cursor: null } as T;
    case "GET /v1/security":
      return {
        api: {
          authentication: "per-launch token",
          browser_origins: "blocked",
          packaged_bind: "127.0.0.1",
        },
        workspace: { private: true, entries: [] },
        models: [],
      } as T;
    case "GET /v1/privacy":
      return {
        model_downloads_allowed: true,
        active_model_operations: [],
        catalog_download_hosts: ["huggingface.co"],
      } as T;
    case "GET /v1/storage": {
      const entry = (mb: number, files: number) => ({
        bytes: mb * 1048576,
        files,
        complete: true,
      });
      return {
        categories: {
          assets: entry(1840, 32),
          models: entry(812, 9),
          cache: entry(64, 120),
          backups: entry(420, 3),
          logs: entry(2, 4),
        },
        database_bytes: 3 * 1048576,
        disk_free: diagnostics.storage_free,
        disk_total: diagnostics.storage_total,
        trash_audio_bytes: 12 * 1048576,
      } as T;
    }
    case "GET /v1/export-presets": {
      const preset = (
        format: string,
        bitrate: number | null,
        sample_rate: number | null,
        channels: number | null,
        loudness_target: number | null,
      ) => ({ format, bitrate, sample_rate, channels, loudness_target });
      return {
        presets: {
          podcast: preset("mp3", 128, 44100, null, -16),
          podcast_mono: preset("mp3", 96, 44100, 1, -19),
          video: preset("m4a", 192, 48000, 2, -14),
          audiobook_acx: preset("mp3", 192, 44100, 1, -19),
          broadcast: preset("wav", null, 48000, null, -23),
          archive: preset("flac", null, null, null, null),
        },
        formats: ["mp3", "m4a", "ogg", "opus", "flac", "wav"],
        bitrates: [64, 96, 128, 160, 192, 256, 320],
      } as T;
    }
    case "POST /v1/exports": {
      const input = body as { asset_ids: string[]; format?: string };
      const extension = input.format ?? "mp3";
      const created = input.asset_ids.map((assetId, index) => {
        const asset = assets.find((item) => item.id === assetId);
        const job = {
          id: `j-export-${Date.now()}-${index}`,
          kind: "encode",
          project_id: asset?.project_id ?? null,
          asset_id: assetId,
          state: "completed",
          progress: 1,
          error: null,
          created: new Date().toISOString(),
          result: {
            extension,
            bytes: Math.round((asset?.duration ?? 1) * 16000),
            file_name:
              (asset?.name ?? "audio").replace(/\.wav$/, "") + "." + extension,
          },
        } as unknown as Job;
        jobs.unshift(job);
        return job;
      });
      return clone(created) as T;
    }
    case "POST /v1/notifications/search":
      return { items: [], next_cursor: null, unread: 0 } as T;
    case "POST /v1/projects": {
      const project: Project = {
        id: "p-" + Math.random().toString(36).slice(2, 8),
        name: (body as { name: string }).name,
        modified: new Date().toISOString(),
        favorite: 0,
        asset_count: 0,
        duration: 0,
        schema_version: 1,
      };
      projects.unshift(project);
      return clone(project) as T;
    }
  }
  const documentMatch = path.match(
    /^\/v1\/projects\/([^/]+)\/documents\/(\w+)$/,
  );
  if (documentMatch) {
    const key = documentMatch[1] + ":" + documentMatch[2];
    if (method === "PUT") {
      const input = body as { revision: number; content: unknown };
      documents[key] = { revision: input.revision + 1, content: input.content };
      return clone(documents[key]) as T;
    }
    return clone(documents[key] ?? { revision: 0, content: {} }) as T;
  }
  if (method === "PATCH" && path.startsWith("/v1/projects/")) {
    const project = projects.find((p) => path.endsWith(p.id));
    if (project) Object.assign(project, body);
    return clone(project) as T;
  }
  if (method === "GET") return [] as T;
  return {} as T;
}
