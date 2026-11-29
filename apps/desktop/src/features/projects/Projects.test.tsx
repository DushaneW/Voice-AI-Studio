// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { Projects, hue, initials } from "./Projects";
import type { Project } from "../../types/domain";

afterEach(cleanup);

const project: Project = {
  id: "p1",
  name: "Weekly Podcast — Episode 42",
  modified: new Date().toISOString(),
  favorite: 0,
  asset_count: 3,
  duration: 125,
  schema_version: 1,
};

it("derives stable initials and hues", () => {
  expect(initials("Weekly Podcast — Episode 42")).toBe("WP");
  expect(initials("(audiobook) draft")).toBe("AD");
  expect(initials("  ")).toBe("?");
  expect(hue("p1")).toBe(hue("p1"));
  expect(hue("p1")).toBeGreaterThanOrEqual(0);
  expect(hue("p1")).toBeLessThan(360);
});

it("opens the project and exposes secondary actions in a menu", () => {
  const handlers = {
    onOpen: vi.fn(),
    onEdit: vi.fn(),
    onDelete: vi.fn(),
    onFavorite: vi.fn(),
  };
  render(<Projects items={[project]} t={(k) => k} {...handlers} />);
  expect(screen.getByText("2:05")).toBeTruthy();
  fireEvent.click(screen.getByRole("heading", { name: project.name }));
  expect(handlers.onOpen).toHaveBeenCalledWith(project);
  fireEvent.click(screen.getByRole("button", { name: "favorite" }));
  expect(handlers.onFavorite).toHaveBeenCalledWith(project);
  fireEvent.click(screen.getByRole("button", { name: "moreActions" }));
  fireEvent.click(screen.getByRole("menuitem", { name: "remove" }));
  expect(handlers.onDelete).toHaveBeenCalledWith(project);
});
