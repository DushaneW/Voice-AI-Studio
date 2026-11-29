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
const ago = (minutes: number) =>
  new Date(now - minutes * 60_000).toISOString();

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
};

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
    id: "kokoro-82m",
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
        { id: "kokoro", installed: true, version: "0.9" },
        { id: "whisper", installed: true, version: "1.1" },
      ] as T;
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
  if (method === "PATCH" && path.startsWith("/v1/projects/")) {
    const project = projects.find((p) => path.endsWith(p.id));
    if (project) Object.assign(project, body);
    return clone(project) as T;
  }
  if (method === "GET") return [] as T;
  return {} as T;
}
