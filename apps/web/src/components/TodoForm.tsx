import { useState, type FormEvent } from "react";
import { CreateTodoSchema } from "@fulldo/shared";
import { useCreateTodo } from "../hooks/useTodos";
import styles from "./TodoForm.module.css";

export function TodoForm() {
  const [title, setTitle] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const createTodo = useCreateTodo();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    // Same schema the backend uses, so the user gets instant feedback.
    const result = CreateTodoSchema.safeParse({ title });
    if (!result.success) {
      setValidationError(result.error.issues[0]?.message ?? "Invalid title");
      return;
    }

    setValidationError(null);
    createTodo.mutate(result.data, { onSuccess: () => setTitle("") });
  }

  const error = validationError ?? createTodo.error?.message;

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <div className={styles.row}>
        <input
          className={styles.input}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="What needs to be done?"
          aria-label="New todo"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "todo-form-error" : undefined}
        />
        <button className={styles.button} type="submit" disabled={createTodo.isPending}>
          Add
        </button>
      </div>
      {error && (
        <p id="todo-form-error" className={styles.error} role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
