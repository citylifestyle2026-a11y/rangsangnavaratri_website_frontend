import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  outputDir: "./node_modules/.cache/playwright-results",
  use: { baseURL: "http://127.0.0.1:4185", channel: process.env.PLAYWRIGHT_CHANNEL },
  webServer: {
    command: "npm run dev -- --host 127.0.0.1 --port 4185 --strictPort",
    url: "http://127.0.0.1:4185",
    env: { VITE_API_BASE_URL: "/api" },
  },
});
