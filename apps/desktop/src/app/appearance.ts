import type { Accent, Density, Theme } from "../types/domain";

export const THEMES: readonly Theme[] = ["dark", "light", "contrast", "system"];
export const ACCENTS: readonly Accent[] = [
  "mint",
  "violet",
  "amber",
  "sky",
  "rose",
];

/** Concrete theme painted on <html>; "system" follows the OS colour scheme. */
export function resolveTheme(
  theme: Theme | undefined,
  prefersLight: boolean,
  prefersContrast = false,
): Exclude<Theme, "system"> {
  if (theme && theme !== "system") return theme;
  if (prefersContrast) return "contrast";
  return prefersLight ? "light" : "dark";
}

export function applyAppearance(
  root: HTMLElement,
  value: {
    theme?: Theme;
    accent?: Accent;
    density?: Density;
  },
  prefersLight: boolean,
  prefersContrast = false,
) {
  root.dataset.theme = resolveTheme(value.theme, prefersLight, prefersContrast);
  const accent = value.accent ?? "mint";
  if (accent === "mint") delete root.dataset.accent;
  else root.dataset.accent = accent;
  root.dataset.density = value.density ?? "comfortable";
}

/** Next theme for the titlebar quick toggle: dark → light → contrast → dark. */
export function nextTheme(theme: Theme | undefined): Theme {
  const order: Theme[] = ["dark", "light", "contrast"];
  const current = theme && theme !== "system" ? theme : "dark";
  return order[(order.indexOf(current) + 1) % order.length];
}
