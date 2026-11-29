// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, expect, it, vi } from "vitest";
vi.mock("../services/runtime", () => ({
  native: false,
  demo: false,
  request: vi.fn().mockRejectedValue(new Error("desktop_required")),
  importAudio: vi.fn(),
  exportAudio: vi.fn(),
}));
import { useWorkstation } from "./useWorkstation";
import { EditorCommandsProvider } from "./commands/EditorCommands";
import { UnsavedChangesProvider } from "./UnsavedChanges";

afterEach(() => vi.useRealTimers());

const wrapper = ({ children }: { children: ReactNode }) => (
  <EditorCommandsProvider>
    <UnsavedChangesProvider>{children}</UnsavedChangesProvider>
  </EditorCommandsProvider>
);

it("dismisses notices automatically", () => {
  vi.useFakeTimers();
  const { result } = renderHook(() => useWorkstation(), { wrapper });
  act(() => result.current.setNotice("Saved"));
  expect(result.current.notice).toBe("Saved");
  act(() => vi.advanceTimersByTime(4300));
  expect(result.current.notice).toBe("");
});
