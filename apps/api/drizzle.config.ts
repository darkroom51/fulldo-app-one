import { defineConfig } from "drizzle-kit";

// Used only by the drizzle-kit CLI (`npm run db:generate`).
// After changing src/db/schema.ts, run it to create a new SQL migration in ./drizzle.
export default defineConfig({
  dialect: "sqlite",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
});
