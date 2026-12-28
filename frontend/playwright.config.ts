import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  use: {
    channel: process.env.MAF_BROWSER || "chrome",
    locale: "es-CO",
  },
  globalSetup: "./tests/preview.ts",
  workers: 2,
});
