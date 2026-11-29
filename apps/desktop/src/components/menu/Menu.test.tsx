// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { Menu } from "./Menu";

afterEach(cleanup);

function setup() {
  const rename = vi.fn();
  const remove = vi.fn();
  render(
    <Menu
      label="More"
      trigger="…"
      items={[
        { id: "rename", label: "Rename", onSelect: rename },
        { id: "off", label: "Disabled", disabled: true, onSelect: vi.fn() },
        { id: "remove", label: "Remove", tone: "danger", onSelect: remove },
      ]}
    />,
  );
  return { rename, remove };
}

it("opens, focuses the first item and runs the chosen action", () => {
  const { remove } = setup();
  const trigger = screen.getByRole("button", { name: "More" });
  fireEvent.click(trigger);
  expect(trigger.getAttribute("aria-expanded")).toBe("true");
  expect(document.activeElement?.textContent).toBe("Rename");
  fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });
  expect(document.activeElement?.textContent).toBe("Remove");
  fireEvent.click(document.activeElement!);
  expect(remove).toHaveBeenCalledOnce();
  expect(screen.queryByRole("menu")).toBeNull();
});

it("closes on Escape and returns focus to the trigger", () => {
  setup();
  const trigger = screen.getByRole("button", { name: "More" });
  fireEvent.click(trigger);
  fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" });
  expect(screen.queryByRole("menu")).toBeNull();
  expect(document.activeElement).toBe(trigger);
});

it("closes when clicking outside", () => {
  setup();
  fireEvent.click(screen.getByRole("button", { name: "More" }));
  fireEvent.pointerDown(document.body);
  expect(screen.queryByRole("menu")).toBeNull();
});
