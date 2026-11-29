// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeAll, expect, it, vi } from "vitest";
import { request, saveExports } from "../../services/runtime";
import { ExportDialog, describePreset } from "./ExportDialog";
import type { Asset } from "../../types/domain";

vi.mock("../../services/runtime", () => ({
  request: vi.fn(),
  saveExport: vi.fn(async () => true),
  saveExports: vi.fn(async () => 2),
}));
beforeAll(() => {
  HTMLDialogElement.prototype.showModal ??= function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close ??= function () {
    this.open = false;
  };
});
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

const assets = [
  { id: "a", name: "one.wav", duration: 61, project_id: "p" },
  { id: "b", name: "two.wav", duration: 5, project_id: "p" },
] as Asset[];
const podcast = {
  format: "mp3",
  bitrate: 128,
  sample_rate: 44100,
  channels: null,
  loudness_target: -16,
};

it("summarises presets", () => {
  expect(describePreset(podcast)).toBe("MP3 · 128 kbps · 44.1 kHz · −16 LUFS");
  expect(
    describePreset({ ...podcast, format: "flac", bitrate: null, channels: 1 }),
  ).toBe("FLAC · 44.1 kHz · mono · −16 LUFS");
});

it("encodes the selected files with a preset and saves them to a folder", async () => {
  vi.mocked(request).mockImplementation(async (method, path, body) => {
    if (path === "/v1/export-presets")
      return {
        presets: { podcast, archive: { ...podcast, format: "flac" } },
        formats: ["mp3", "flac"],
        bitrates: [128],
      };
    if (method === "POST" && path === "/v1/exports")
      return (body as { asset_ids: string[] }).asset_ids.map((id) => ({
        id: "job-" + id,
        asset_id: id,
        kind: "encode",
        state: "completed",
        result: { file_name: id + ".mp3", bytes: 2048, extension: "mp3" },
      }));
    return [];
  });
  const onSaved = vi.fn();
  render(
    <ExportDialog
      assets={assets}
      initial={["a"]}
      t={(key) => key}
      locale="en"
      onClose={vi.fn()}
      onError={vi.fn()}
      onSaved={onSaved}
    />,
  );
  await screen.findByRole("radio", { name: /presetPodcast/ });
  fireEvent.click(screen.getByRole("checkbox", { name: /two\.wav/ }));
  fireEvent.click(screen.getByRole("button", { name: "startExport" }));
  await waitFor(() =>
    expect(request).toHaveBeenCalledWith("POST", "/v1/exports", {
      asset_ids: ["a", "b"],
      preset: "podcast",
    }),
  );
  fireEvent.click(
    await screen.findByRole("button", { name: /saveAllToFolder/ }),
  );
  await waitFor(() => expect(onSaved).toHaveBeenCalledWith(2));
  expect(saveExports).toHaveBeenCalledWith([
    { jobId: "job-a", fileName: "a.mp3" },
    { jobId: "job-b", fileName: "b.mp3" },
  ]);
});
