import { defineConfig, devices } from "@playwright/test";

// Dedicated ports so E2E never touches your dev servers or your local database.
const API_PORT = 3100;
const WEB_PORT = 5180;

export default defineConfig({
  testDir: "./tests",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],

  // Playwright starts both servers before the tests and stops them afterwards.
  webServer: [
    {
      command: "npm run start -w @fulldo/api",
      cwd: "..",
      url: `http://localhost:${API_PORT}/api/health`,
      env: {
        PORT: String(API_PORT),
        DATABASE_URL: ":memory:", // fresh, empty DB on every run
        NODE_ENV: "test",
        LOG_LEVEL: "warn",
      },
      reuseExistingServer: false,
    },
    {
      command: `npm run dev -w @fulldo/web -- --port ${WEB_PORT} --strictPort`,
      cwd: "..",
      url: `http://localhost:${WEB_PORT}`,
      env: { API_URL: `http://localhost:${API_PORT}` },
      reuseExistingServer: false,
    },
  ],
});
