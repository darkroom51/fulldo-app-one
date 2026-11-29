import { asc, eq } from "drizzle-orm";
import type { CreateTodoInput, Todo, UpdateTodoInput } from "@fulldo/shared";
import type { Db } from "../db/client.ts";
import { todos, type TodoRow } from "../db/schema.ts";
import { NotFoundError } from "../errors.ts";

/** Converts a database row into the shape the API sends to clients. */
function toTodo(row: TodoRow): Todo {
  return {
    id: row.id,
    title: row.title,
    completed: row.completed,
    createdAt: row.createdAt.toISOString(),
  };
}

/**
 * Business logic for todos. This is the only place that talks to the `todos` table.
 * It receives already-validated input and returns plain objects.
 */
export function createTodosService(db: Db) {
  return {
    async list(): Promise<Todo[]> {
      const rows = await db.select().from(todos).orderBy(asc(todos.createdAt), asc(todos.id));
      return rows.map(toTodo);
    },

    async create(input: CreateTodoInput): Promise<Todo> {
      const [row] = await db.insert(todos).values({ title: input.title }).returning();
      return toTodo(row!);
    },

    async update(id: number, input: UpdateTodoInput): Promise<Todo> {
      const [row] = await db.update(todos).set(input).where(eq(todos.id, id)).returning();
      if (!row) throw new NotFoundError(`Todo ${id} not found`);
      return toTodo(row);
    },

    async remove(id: number): Promise<void> {
      const deleted = await db.delete(todos).where(eq(todos.id, id)).returning({ id: todos.id });
      if (deleted.length === 0) throw new NotFoundError(`Todo ${id} not found`);
    },
  };
}

export type TodosService = ReturnType<typeof createTodosService>;
