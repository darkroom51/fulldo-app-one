import { z } from "zod";
import {
  TodoSchema,
  type ApiErrorBody,
  type CreateTodoInput,
  type Todo,
  type UpdateTodoInput,
} from "@fulldo/shared";

/** Error thrown for any non-2xx response, carrying the server's message. */
export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

/**
 * Thin wrapper around `fetch`: JSON in, JSON out, errors thrown as `ApiError`.
 * Paths are relative (`/api/...`) – in dev Vite proxies them, in production nginx does.
 */
async function request(path: string, init?: RequestInit): Promise<unknown> {
  const url = new URL(`/api${path}`, window.location.origin);
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });

  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as ApiErrorBody | null;
    throw new ApiError(res.status, body?.error.message ?? res.statusText);
  }

  return res.status === 204 ? undefined : res.json();
}

// Responses are validated with the shared schemas, so a backend change that breaks
// the contract fails loudly here instead of causing weird UI bugs.
export const todosApi = {
  async list(): Promise<Todo[]> {
    return z.array(TodoSchema).parse(await request("/todos"));
  },

  async create(input: CreateTodoInput): Promise<Todo> {
    const data = await request("/todos", { method: "POST", body: JSON.stringify(input) });
    return TodoSchema.parse(data);
  },

  async update(id: number, input: UpdateTodoInput): Promise<Todo> {
    const data = await request(`/todos/${id}`, { method: "PATCH", body: JSON.stringify(input) });
    return TodoSchema.parse(data);
  },

  async remove(id: number): Promise<void> {
    await request(`/todos/${id}`, { method: "DELETE" });
  },
};
