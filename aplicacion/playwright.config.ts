import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  workers: 1,
  use: { locale: "es-CO", channel: process.env.MAF_BROWSER || "chrome" },
  globalSetup: "./tests/iniciar.ts",
});
