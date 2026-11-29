import { describe, expect, it } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TodoForm } from "./TodoForm";
import { renderWithClient } from "../test/render";
import { getTodos } from "../test/handlers";

describe("TodoForm", () => {
  it("creates a todo and clears the input", async () => {
    const user = userEvent.setup();
    renderWithClient(<TodoForm />);

    const input = screen.getByRole("textbox", { name: "New todo" });
    await user.type(input, "Buy milk");
    await user.click(screen.getByRole("button", { name: "Add" }));

    await waitFor(() => expect(input).toHaveValue(""));
    expect(getTodos().map((t) => t.title)).toEqual(["Buy milk WLD"]);
  });

  it("shows a validation error and does not call the API for an empty title", async () => {
    const user = userEvent.setup();
    renderWithClient(<TodoForm />);

    await user.click(screen.getByRole("button", { name: "Add" }));

    expect(screen.getByRole("alert")).toHaveTextContent("Title is required");
    expect(getTodos()).toEqual([]);
  });
});
