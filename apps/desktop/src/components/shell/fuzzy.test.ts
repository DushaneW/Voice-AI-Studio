import { expect, it } from "vitest";
import { fuzzyFilter, fuzzyScore } from "./fuzzy";

it("matches subsequences and rejects missing letters", () => {
  expect(fuzzyScore("nwpr", "New project")).not.toBeNull();
  expect(fuzzyScore("xyz", "New project")).toBeNull();
  expect(fuzzyScore("", "anything")).toBe(0);
});

it("ranks substring and word-start matches first", () => {
  const items = [
    "Export audio",
    "Open project",
    "Settings",
    "Speech synthesis",
  ];
  expect(fuzzyFilter(items, "set", (x) => x)[0]).toBe("Settings");
  expect(fuzzyFilter(items, "op", (x) => x)[0]).toBe("Open project");
  expect(fuzzyFilter(items, "ss", (x) => x)).toEqual([
    "Speech synthesis",
    "Settings",
  ]);
});

it("keeps the original order when nothing is typed", () => {
  const items = ["b", "a", "c"];
  expect(fuzzyFilter(items, "", (x) => x)).toEqual(items);
});
