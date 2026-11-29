import { describe, expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { TodoList } from "./TodoList";
import { renderWithClient } from "../test/render";
import { resetTodos } from "../test/handlers";
import { server } from "../test/server";

describe("TodoList", () => {
  it("shows an empty state", async () => {
    renderWithClient(<TodoList />);

    expect(await screen.findByText(/nothing to do/i)).toBeInTheDocument();
  });

  it("renders todos and the remaining counter", async () => {
    resetTodos([
      { title: "Buy milk", completed: false },
      { title: "Walk the dog", completed: true },
    ]);
    renderWithClient(<TodoList />);

    const list = await screen.findByRole("list", { name: "Todos" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByRole("checkbox", { name: "Walk the dog" })).toBeChecked();
    expect(screen.getByText("1 of 2 left")).toBeInTheDocument();
  });

  it("shows an error when loading fails", async () => {
    server.use(
      http.get("*/api/todos", () =>
        HttpResponse.json({ error: { message: "Database is down" } }, { status: 500 }),
      ),
    );
    renderWithClient(<TodoList />);

    expect(await screen.findByRole("alert")).toHaveTextContent("Database is down");
  });
});
