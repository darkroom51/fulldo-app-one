import { pino } from "pino";
import { createApp } from "../src/app.ts";
import { createDb } from "../src/db/client.ts";

/** Fresh in-memory database with all migrations applied. Each call is fully isolated. */
export function createTestDb() {
  return createDb(":memory:");
}

/** Express app backed by a fresh in-memory database and a silent logger. */
export async function createTestApp() {
  const db = await createTestDb();
  const app = createApp({ db, logger: pino({ level: "silent" }) });
  return { app, db };
}
