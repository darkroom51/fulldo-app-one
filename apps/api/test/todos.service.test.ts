import { beforeEach, describe, expect, it } from "vitest";
import { createTodosService, type TodosService } from "../src/todos/todos.service.ts";
import { NotFoundError } from "../src/errors.ts";
import { createTestDb } from "./helpers.ts";

// Unit-level tests: the service against a real (in-memory) SQLite database, no HTTP involved.
describe("todos service", () => {
  let service: TodosService;

  beforeEach(async () => {
    service = createTodosService(await createTestDb());
  });

  it("starts with an empty list", async () => {
    expect(await service.list()).toEqual([]);
  });

  it("creates a todo with defaults", async () => {
    const todo = await service.create({ title: "Buy milk" });

    expect(todo).toMatchObject({ id: 1, title: "Buy milk", completed: false });
    expect(new Date(todo.createdAt).toString()).not.toBe("Invalid Date");
  });

  it("lists todos in creation order", async () => {
    await service.create({ title: "First" });
    await service.create({ title: "Second" });

    const titles = (await service.list()).map((t) => t.title);
    expect(titles).toEqual(["First", "Second"]);
  });

  it("updates only the given fields", async () => {
    const todo = await service.create({ title: "Buy milk" });

    const updated = await service.update(todo.id, { completed: true });

    expect(updated).toMatchObject({ id: todo.id, title: "Buy milk", completed: true });
  });

  it("removes a todo", async () => {
    const todo = await service.create({ title: "Buy milk" });

    await service.remove(todo.id);

    expect(await service.list()).toEqual([]);
  });

  it("throws NotFoundError for unknown ids", async () => {
    await expect(service.update(999, { completed: true })).rejects.toBeInstanceOf(NotFoundError);
    await expect(service.remove(999)).rejects.toBeInstanceOf(NotFoundError);
  });
});
