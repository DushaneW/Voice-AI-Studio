// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, expect, it } from "vitest";
import { ShortcutsDialog, shortcutKeys } from "./ShortcutsDialog";

beforeAll(() => {
  HTMLDialogElement.prototype.showModal ??= function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close ??= function () {
    this.open = false;
  };
});
afterEach(cleanup);

it("maps modifiers to platform keys", () => {
  expect(shortcutKeys("mod+shift+k", false)).toEqual(["Ctrl", "Shift", "K"]);
  expect(shortcutKeys("mod+k", true)).toEqual(["⌘", "K"]);
  expect(shortcutKeys("shift+?", false)).toEqual(["Shift", "?"]);
});

it("lists only commands that have a shortcut", () => {
  render(
    <ShortcutsDialog
      mac={false}
      t={(key) => key}
      onClose={() => {}}
      commands={[
        { id: "a", label: "palette", shortcut: "mod+k", run: () => {} },
        { id: "b", label: "settings", run: () => {} },
      ]}
    />,
  );
  expect(screen.getByText("palette")).toBeTruthy();
  expect(screen.queryByText("settings")).toBeNull();
  expect(screen.getByText("Ctrl")).toBeTruthy();
});
