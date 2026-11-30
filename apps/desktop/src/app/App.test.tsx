// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  render,
  screen,
  fireEvent,
  waitFor,
} from "@testing-library/react";
import App from "./App";
import { Jobs } from "../features/jobs/Jobs";
import { translator } from "./i18n";
vi.mock("../services/runtime", () => ({
  native: false,
  request: vi.fn().mockRejectedValue(new Error("desktop_required")),
  importAudio: vi.fn(),
  exportAudio: vi.fn(),
  exportDiagnostics: vi.fn(),
}));
afterEach(cleanup);
describe("Disconnected desktop shell", () => {
  it("disables writes and shows no invented hardware readings", async () => {
    render(<App />);
    // Header button and the dashboard quick action must both be disabled.
    await waitFor(() =>
      expect(
        screen
          .getAllByRole("button", { name: "New project" })
          .map((button) => button.hasAttribute("disabled")),
      ).toEqual([true, true]),
    );
    expect(screen.getByText("CPU - · GPU -")).toBeTruthy();
    expect(screen.getByText(/Open NEXUS desktop/)).toBeTruthy();
  });
  it("navigates and changes language without a runtime", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    fireEvent.change(screen.getByLabelText("Language"), {
      target: { value: "pl" },
    });
    expect(screen.getByRole("heading", { name: "Ustawienia" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Zadania" }));
    expect(screen.getByText("Brak zadań")).toBeTruthy();
  });
  it("renders fractional measured job progress as a percentage", () => {
    render(
      <Jobs
        onChanged={() => {}}
        onError={() => {}}
        assets={[]}
        jobs={[
          {
            id: "j",
            project_id: "p",
            asset_id: "a",
            kind: "analyze",
            state: "running",
            progress: 0.42,
            result: null,
            error: null,
            created: "",
          },
        ]}
        onAction={() => {}}
        t={translator("en")}
      />,
    );
    expect(screen.getByText("42%")).toBeTruthy();
    expect(screen.getByRole("progressbar").getAttribute("max")).toBe("1");
  });
});
describe("Keyboard access", () => {
  it("offers a skip link to the main content", () => {
    render(<App />);
    const link = screen.getByRole("link", { name: "Skip to content" });
    expect(link.getAttribute("href")).toBe("#main-content");
    expect(document.getElementById("main-content")?.tagName).toBe("MAIN");
  });
});
