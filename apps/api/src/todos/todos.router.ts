import { Router } from "express";
import { CreateTodoSchema, TodoIdParamsSchema, UpdateTodoSchema } from "@fulldo/shared";
import type { TodosService } from "./todos.service.ts";

/**
 * HTTP layer for todos: read the request, validate it, call the service, send the response.
 *
 * `Schema.parse()` throws a ZodError on invalid input; Express 5 forwards errors thrown
 * in async handlers to the error handler, which responds with 400.
 */
export function createTodosRouter(service: TodosService): Router {
  const router = Router();

  router.get("/", async (_req, res) => {
    res.json(await service.list());
  });

  router.post("/", async (req, res) => {
    const input = CreateTodoSchema.parse(req.body);
    res.status(201).json(await service.create(input));
  });

  router.patch("/:id", async (req, res) => {
    const { id } = TodoIdParamsSchema.parse(req.params);
    const input = UpdateTodoSchema.parse(req.body);
    res.json(await service.update(id, input));
  });

  router.delete("/:id", async (req, res) => {
    const { id } = TodoIdParamsSchema.parse(req.params);
    await service.remove(id);
    res.status(204).end();
  });

  return router;
}
