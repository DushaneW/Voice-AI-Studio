// @vitest-environment jsdom
import { expect, it } from "vitest";
import { applyAppearance, nextTheme, resolveTheme } from "./appearance";

it("resolves the system theme from OS preferences", () => {
  expect(resolveTheme("system", true)).toBe("light");
  expect(resolveTheme("system", false)).toBe("dark");
  expect(resolveTheme("system", false, true)).toBe("contrast");
  expect(resolveTheme(undefined, true)).toBe("light");
  expect(resolveTheme("contrast", true)).toBe("contrast");
});

it("writes theme, accent and density to the root element", () => {
  const root = document.createElement("html");
  applyAppearance(
    root,
    { theme: "light", accent: "violet", density: "compact" },
    false,
  );
  expect(root.dataset).toMatchObject({
    theme: "light",
    accent: "violet",
    density: "compact",
  });
  applyAppearance(root, {}, false);
  expect(root.dataset.accent).toBeUndefined();
  expect(root.dataset.density).toBe("comfortable");
});

it("cycles the quick theme toggle", () => {
  expect(nextTheme("dark")).toBe("light");
  expect(nextTheme("light")).toBe("contrast");
  expect(nextTheme("contrast")).toBe("dark");
  expect(nextTheme("system")).toBe("light");
});
