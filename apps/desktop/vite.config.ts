/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [react()],
  server: { port: 1420, strictPort: true },
  clearScreen: false,
  test: {
    setupFiles: ["./src/test/setup.ts"],
    // Playwright owns e2e/; Vitest runs only unit and component tests.
    include: ["src/**/*.test.{ts,tsx}"],
    // The transcript editor tests render ~1000 segments in jsdom; under a
    // full parallel run on Windows they can exceed the 5 s default.
    testTimeout: 15000,
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/**/*.test.{ts,tsx}", "src/test/**", "src/**/*.d.ts"],
      reporter: ["text-summary", "lcov"],
      // Floors a little under the current numbers: CI fails if coverage drops.
      thresholds: { statements: 80, lines: 80, branches: 74, functions: 52 },
    },
  },
});
