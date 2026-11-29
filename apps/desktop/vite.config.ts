/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [react()],
  server: { port: 1420, strictPort: true },
  clearScreen: false,
  test: {
    setupFiles: ["./src/test/setup.ts"],
    // The transcript editor tests render ~1000 segments in jsdom; under a
    // full parallel run on Windows they can exceed the 5 s default.
    testTimeout: 15000,
  },
});
