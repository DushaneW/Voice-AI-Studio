import { expect, test } from "@playwright/test";

test("timeline arrange view navigates between markers", async ({ page }) => {
  await page.goto("/?page=timeline&project=p-podcast");
  const arrange = page.getByLabel("Multitrack arrangement");
  await expect(arrange).toBeVisible();
  // The sample timeline has six clips across four tracks.
  await expect(arrange.getByRole("button", { name: /\.wav, / })).toHaveCount(6);
  const cursor = page.getByRole("slider", { name: "Edit cursor" });
  await page.locator("body").click({ position: { x: 5, y: 5 } });
  await page.keyboard.press("]");
  await expect(cursor).toHaveAttribute("aria-valuenow", "12");
  await page.keyboard.press("]");
  await expect(cursor).toHaveAttribute("aria-valuenow", "61");
  await page.keyboard.press("[");
  await expect(cursor).toHaveAttribute("aria-valuenow", "12");
});

test("export dialog encodes with a preset", async ({ page }) => {
  await page.goto("/?page=media&project=p-podcast");
  await page.getByRole("button", { name: "host-mic.wav" }).click();
  await page.getByRole("button", { name: "Export as…" }).click();
  const dialog = page.getByRole("dialog", { name: "Export audio" });
  await expect(
    dialog.getByRole("radio", { name: /Podcast/ }).first(),
  ).toHaveAttribute("aria-checked", "true");
  await dialog.getByRole("radio", { name: /Audiobook \(ACX\)/ }).click();
  await dialog.getByRole("button", { name: "Encode" }).click();
  await expect(
    dialog.getByRole("button", { name: "Save file…" }),
  ).toBeEnabled();
});

test("dialogue mode casts a voice per speaker", async ({ page }) => {
  await page.goto("/?page=tts&project=p-podcast");
  await page.getByRole("tab", { name: "Dialogue" }).click();
  await page
    .getByRole("textbox")
    .first()
    .fill(
      "Host: Welcome back!\nGuest: Thanks for having me.\nHost: Let's begin.",
    );
  await expect(
    page.getByRole("combobox", { name: "Voice: Host" }),
  ).toBeVisible();
  await expect(
    page.getByRole("combobox", { name: "Voice: Guest" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Generate speech" }),
  ).toBeEnabled();
});
