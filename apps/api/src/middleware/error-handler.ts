import type { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError } from "zod";
import type { ApiErrorBody } from "@fulldo/shared";
import { NotFoundError } from "../errors.ts";

/** Catches requests that did not match any route. */
export const notFoundHandler: RequestHandler = (req, res) => {
  const body: ApiErrorBody = { error: { message: `Route ${req.method} ${req.path} not found` } };
  res.status(404).json(body);
};

/**
 * Central place that turns any thrown error into a JSON response.
 * Express recognises error handlers by their 4 arguments, so `_next` must stay.
 */
export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  if (err instanceof ZodError) {
    const body: ApiErrorBody = {
      error: {
        message: "Validation failed",
        details: err.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
    };
    res.status(400).json(body);
    return;
  }

  if (err instanceof NotFoundError) {
    res.status(404).json({ error: { message: err.message } } satisfies ApiErrorBody);
    return;
  }

  // Errors from Express itself, e.g. malformed JSON body (status 400).
  if (typeof err?.status === "number" && err.status >= 400 && err.status < 500) {
    res.status(err.status).json({ error: { message: err.message } } satisfies ApiErrorBody);
    return;
  }

  // Anything else is a bug: log details, but never leak them to the client.
  req.log.error({ err }, "Unhandled error");
  res.status(500).json({ error: { message: "Internal server error" } } satisfies ApiErrorBody);
};
