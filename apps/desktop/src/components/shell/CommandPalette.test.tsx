// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, expect, it, vi } from "vitest";
import { CommandPalette } from "./CommandPalette";

beforeAll(() => {
  HTMLDialogElement.prototype.showModal ??= function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close ??= function () {
    this.open = false;
  };
});
afterEach(cleanup);

it("moves the selection with arrow keys and runs it with Enter", () => {
  const first = vi.fn();
  const second = vi.fn();
  const onClose = vi.fn();
  render(
    <CommandPalette
      t={(key) => key}
      onClose={onClose}
      commands={[
        { id: "a", label: "newProject", run: first },
        { id: "off", label: "export", enabled: false, run: vi.fn() },
        { id: "b", label: "settings", run: second },
      ]}
    />,
  );
  const input = screen.getByRole("combobox");
  fireEvent.keyDown(input, { key: "ArrowDown" });
  expect(screen.getByRole("option", { selected: true }).textContent).toContain(
    "settings",
  );
  fireEvent.keyDown(input, { key: "Enter" });
  expect(second).toHaveBeenCalledOnce();
  expect(first).not.toHaveBeenCalled();
  expect(onClose).toHaveBeenCalledOnce();
});

it("filters with fuzzy matching", () => {
  render(
    <CommandPalette
      t={(key) => key}
      onClose={vi.fn()}
      commands={[
        { id: "a", label: "newProject", run: vi.fn() },
        { id: "b", label: "settings", run: vi.fn() },
      ]}
    />,
  );
  fireEvent.change(screen.getByRole("combobox"), { target: { value: "nwp" } });
  expect(screen.getAllByRole("option")).toHaveLength(1);
});
