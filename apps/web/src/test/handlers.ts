import { http, HttpResponse } from "msw";
import type { CreateTodoInput, Todo, UpdateTodoInput } from "@fulldo/shared";

/**
 * A tiny fake backend used in component tests. MSW intercepts `fetch` calls,
 * so components run their real data-fetching code without a real server.
 */
let todos: Todo[] = [];
let nextId = 1;

export function resetTodos(initial: Omit<Todo, "id" | "createdAt">[] = []) {
  nextId = 1;
  todos = initial.map((t) => ({ ...t, id: nextId++, createdAt: new Date().toISOString() }));
}

export function getTodos() {
  return todos;
}

export const handlers = [
  http.get("*/api/todos", () => HttpResponse.json(todos)),

  http.post("*/api/todos", async ({ request }) => {
    const { title } = (await request.json()) as CreateTodoInput;
    const todo: Todo = {
      id: nextId++,
      title,
      completed: false,
      createdAt: new Date().toISOString(),
    };
    todos.push(todo);
    return HttpResponse.json(todo, { status: 201 });
  }),

  http.patch("*/api/todos/:id", async ({ params, request }) => {
    const input = (await request.json()) as UpdateTodoInput;
    const todo = todos.find((t) => t.id === Number(params.id));
    if (!todo) return HttpResponse.json({ error: { message: "Not found" } }, { status: 404 });
    Object.assign(todo, input);
    return HttpResponse.json(todo);
  }),

  http.delete("*/api/todos/:id", ({ params }) => {
    todos = todos.filter((t) => t.id !== Number(params.id));
    return new HttpResponse(null, { status: 204 });
  }),
];
