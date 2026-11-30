import { invoke, isTauri } from "@tauri-apps/api/core";
export const native = isTauri();
/**
 * Browser-only preview backed by in-memory sample data (VITE_NEXUS_DEMO=1).
 * Reading `import.meta.env` directly lets Vite drop the demo chunk from
 * release builds.
 */
export const demo = import.meta.env.VITE_NEXUS_DEMO === "1" && !native;
export async function request<T>(
  method: string,
  path: string,
  body?: unknown,
): Promise<T> {
  if (demo) {
    const { demoRequest } = await import("./demo");
    return demoRequest<T>(method, path, body);
  }
  if (!native) throw new Error("desktop_required");
  return invoke<T>("runtime_request", { method, path, body: body ?? null });
}
export async function importAudio(projectId: string): Promise<boolean> {
  if (!native) throw new Error("desktop_required");
  return invoke<boolean>("import_audio", { projectId });
}
export async function audioUrl(assetId: string): Promise<string> {
  const bytes = await invoke<ArrayBuffer>("read_audio", { assetId });
  return URL.createObjectURL(new Blob([bytes], { type: "audio/wav" }));
}
export async function exportAudio(assetId: string): Promise<boolean> {
  return invoke<boolean>("export_audio", { assetId });
}
/** Saves a finished encode job through the native save dialog. */
export async function saveExport(
  jobId: string,
  fileName: string,
): Promise<boolean> {
  if (demo) return true;
  return invoke<boolean>("save_export", { jobId, fileName });
}
/** Saves several finished encode jobs into one picked folder. */
export async function saveExports(
  exports: { jobId: string; fileName: string }[],
): Promise<number> {
  if (demo) return exports.length;
  return invoke<number>("save_exports", {
    exports: exports.map((item) => [item.jobId, item.fileName]),
  });
}
export async function exportDiagnostics(): Promise<boolean> {
  return invoke<boolean>("export_diagnostics");
}

export async function exportTranscript(
  transcriptId: string,
  format: "srt" | "vtt" | "txt" | "json",
): Promise<boolean> {
  return invoke("export_transcript", { transcriptId, format });
}

export async function backupProject(projectId: string): Promise<boolean> {
  return invoke("backup_project", { projectId });
}
export async function restoreProject(): Promise<boolean> {
  return invoke("restore_project");
}

export async function restartRuntime(): Promise<void> {
  if (!native) throw new Error("desktop_required");
  return invoke<void>("restart_runtime");
}
export async function runtimeLog(): Promise<string> {
  if (!native) throw new Error("desktop_required");
  return invoke<string>("runtime_log");
}

export async function saveRecording(
  projectId: string,
  wav: ArrayBuffer,
  requestId: string,
): Promise<{ id: string }> {
  if (!native) throw new Error("desktop_required");
  return invoke("save_recording", wav, {
    headers: { "x-project-id": projectId, "x-request-id": requestId },
  });
}

export async function microphonePermission(enabled: boolean): Promise<void> {
  if (native) await invoke("microphone_permission", { enabled });
}
