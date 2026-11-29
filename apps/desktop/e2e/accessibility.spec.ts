import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// Every main screen, in each theme, must have no axe violations (WCAG 2.1 AA
// rules plus axe best practices such as landmarks and heading order).
const pages = [
  "home",
  "projects",
  "media",
  "timeline",
  "tts",
  "jobs",
  "settings",
];
const themes = ["dark", "light", "contrast"];

for (const theme of themes) {
  for (const name of pages) {
    test(`${name} has no accessibility violations (${theme})`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(`/?theme=${theme}&page=${name}&project=p-podcast`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await page.waitForLoadState("networkidle");
      const results = await new AxeBuilder({ page }).analyze();
      expect(
        results.violations.map(
          (v) =>
            `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`,
        ),
      ).toEqual([]);
    });
  }
}
