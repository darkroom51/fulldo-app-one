import { beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import type { Express } from "express";
import { createTestApp } from "./helpers.ts";

// Integration tests: real HTTP requests through the whole stack (router → service → DB).
describe("Todos API", () => {
  let app: Express;

  beforeEach(async () => {
    ({ app } = await createTestApp());
  });

  it("GET /api/health returns ok", async () => {
    const res = await request(app).get("/api/health");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });

  describe("POST /api/todos", () => {
    it("creates a todo and trims the title", async () => {
      const res = await request(app).post("/api/todos").send({ title: "  Buy milk  " });

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ id: 1, title: "Buy milk", completed: false });
    });

    it("rejects an empty title with 400 and details", async () => {
      const res = await request(app).post("/api/todos").send({ title: "   " });

      expect(res.status).toBe(400);
      expect(res.body.error.message).toBe("Validation failed");
      expect(res.body.error.details).toEqual([{ path: "title", message: "Title is required" }]);
    });

    it("rejects malformed JSON with 400", async () => {
      const res = await request(app)
        .post("/api/todos")
        .set("Content-Type", "application/json")
        .send("{ not json");

      expect(res.status).toBe(400);
    });
  });

  it("GET /api/todos returns created todos", async () => {
    await request(app).post("/api/todos").send({ title: "A" });
    await request(app).post("/api/todos").send({ title: "B" });

    const res = await request(app).get("/api/todos");

    expect(res.status).toBe(200);
    expect(res.body.map((t: { title: string }) => t.title)).toEqual(["A", "B"]);
  });

  describe("PATCH /api/todos/:id", () => {
    it("marks a todo as completed", async () => {
      const created = await request(app).post("/api/todos").send({ title: "A" });

      const res = await request(app)
        .patch(`/api/todos/${created.body.id}`)
        .send({ completed: true });

      expect(res.status).toBe(200);
      expect(res.body.completed).toBe(true);
    });

    it("returns 404 for an unknown todo", async () => {
      const res = await request(app).patch("/api/todos/999").send({ completed: true });

      expect(res.status).toBe(404);
    });

    it("returns 400 for an empty body", async () => {
      const created = await request(app).post("/api/todos").send({ title: "A" });

      const res = await request(app).patch(`/api/todos/${created.body.id}`).send({});

      expect(res.status).toBe(400);
    });

    it("returns 400 for a non-numeric id", async () => {
      const res = await request(app).patch("/api/todos/abc").send({ completed: true });

      expect(res.status).toBe(400);
    });
  });

  describe("DELETE /api/todos/:id", () => {
    it("deletes a todo", async () => {
      const created = await request(app).post("/api/todos").send({ title: "A" });

      const res = await request(app).delete(`/api/todos/${created.body.id}`);

      expect(res.status).toBe(204);
      expect((await request(app).get("/api/todos")).body).toEqual([]);
    });

    it("returns 404 for an unknown todo", async () => {
      const res = await request(app).delete("/api/todos/999");

      expect(res.status).toBe(404);
    });
  });

  it("returns 404 JSON for unknown routes", async () => {
    const res = await request(app).get("/api/nope");

    expect(res.status).toBe(404);
    expect(res.body.error.message).toContain("not found");
  });
});
