import express from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import type { Logger } from "pino";
import type { Db } from "./db/client.ts";
import { createTodosService } from "./todos/todos.service.ts";
import { createTodosRouter } from "./todos/todos.router.ts";
import { errorHandler, notFoundHandler } from "./middleware/error-handler.ts";

type AppDeps = {
  db: Db;
  logger: Logger;
};

/**
 * Builds the Express app without starting a server.
 * Dependencies are passed in, so tests can use an in-memory DB and a silent logger.
 */
export function createApp({ db, logger }: AppDeps) {
  const app = express();

  // Middleware runs top to bottom for every request.
  app.use(helmet()); // secure HTTP headers
  app.use(
    // One log line per request (and `req.log` in handlers). Keep only the useful fields.
    pinoHttp({
      logger,
      serializers: {
        req: (req) => ({ id: req.id, method: req.method, url: req.url }),
        res: (res) => ({ statusCode: res.statusCode }),
      },
    }),
  );
  app.use(express.json({ limit: "10kb" })); // parse JSON bodies into `req.body`

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/api/todos", createTodosRouter(createTodosService(db)));

  // Must be registered after all routes.
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
