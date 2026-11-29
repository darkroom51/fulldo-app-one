import { describe, expect, it } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { TodoList } from "./TodoList";
import { renderWithClient } from "../test/render";
import { getTodos, resetTodos } from "../test/handlers";
import { server } from "../test/server";

// TodoItem is rendered through TodoList, so it reads from the same query cache as in the real app.
describe("TodoItem", () => {
  it("toggles a todo", async () => {
    resetTodos([{ title: "Buy milk", completed: false }]);
    const user = userEvent.setup();
    renderWithClient(<TodoList />);

    const checkbox = await screen.findByRole("checkbox", { name: "Buy milk" });
    await user.click(checkbox);

    expect(checkbox).toBeChecked();
    await waitFor(() => expect(getTodos()[0]?.completed).toBe(true));
  });

  it("rolls back the optimistic toggle when the server fails", async () => {
    resetTodos([{ title: "Buy milk", completed: false }]);
    server.use(http.patch("*/api/todos/:id", () => new HttpResponse(null, { status: 500 })));
    const user = userEvent.setup();
    renderWithClient(<TodoList />);

    const checkbox = await screen.findByRole("checkbox", { name: "Buy milk" });
    await user.click(checkbox);

    await waitFor(() => expect(checkbox).not.toBeChecked());
  });

  it("deletes a todo", async () => {
    resetTodos([{ title: "Buy milk", completed: false }]);
    const user = userEvent.setup();
    renderWithClient(<TodoList />);

    await user.click(await screen.findByRole("button", { name: 'Delete "Buy milk"' }));

    expect(await screen.findByText(/nothing to do/i)).toBeInTheDocument();
    expect(getTodos()).toEqual([]);
  });
});
