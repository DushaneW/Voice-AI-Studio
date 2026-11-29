import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests run the real UI in Chromium against demo mode (in-memory
 * sample data), so they need neither the Rust supervisor nor the Python runtime.
 * PLAYWRIGHT_CHROMIUM may point at a locally installed Chromium build.
 */
export default defineConfig({
  testDir: "e2e",
  timeout: 30_000,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: {
    baseURL: "http://127.0.0.1:1421",
    trace: "retain-on-failure",
    viewport: { width: 1440, height: 900 },
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 900 },
        launchOptions: process.env.PLAYWRIGHT_CHROMIUM
          ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM }
          : {},
      },
    },
  ],
  webServer: {
    command: "npx vite --host 127.0.0.1 --port 1421 --strictPort --mode demo",
    url: "http://127.0.0.1:1421",
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
