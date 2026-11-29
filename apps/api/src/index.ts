import { pino } from "pino";
import { loadConfig } from "./config.ts";
import { createDb } from "./db/client.ts";
import { createApp } from "./app.ts";

/** Entry point: wires real dependencies together and starts listening. */
const config = loadConfig();

const logger = pino({
  level: config.LOG_LEVEL,
  // Human-friendly logs locally, JSON logs (for log collectors) everywhere else.
  transport: config.NODE_ENV === "development" ? { target: "pino-pretty" } : undefined,
});

const db = await createDb(config.DATABASE_URL);
const app = createApp({ db, logger });

const server = app.listen(config.PORT, () => {
  logger.info(`API listening on http://localhost:${config.PORT}`);
});

/** Finish in-flight requests and close the DB before exiting (e.g. on `docker stop`). */
function shutdown(signal: string) {
  logger.info(`${signal} received, shutting down`);
  server.close(() => {
    db.$client.close();
    process.exit(0);
  });
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
