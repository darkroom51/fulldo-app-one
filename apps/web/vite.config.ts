import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// Where the dev server forwards `/api/*` requests. Overridden in E2E tests.
const apiUrl = process.env.API_URL ?? "http://localhost:3000";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // The browser only ever talks to the Vite server (same origin, so no CORS needed).
    // Vite forwards API calls to Express, just like nginx does in production.
    proxy: { "/api": apiUrl },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    css: { modules: { classNameStrategy: "non-scoped" } },
  },
});
