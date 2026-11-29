import type { Todo } from "@fulldo/shared";
import { useDeleteTodo, useToggleTodo } from "../hooks/useTodos";
import styles from "./TodoItem.module.css";

type TodoItemProps = {
  todo: Todo;
};

export function TodoItem({ todo }: TodoItemProps) {
  const toggleTodo = useToggleTodo();
  const deleteTodo = useDeleteTodo();

  return (
    <li className={styles.item}>
      <label className={styles.label}>
        <input type="checkbox" checked={todo.completed} onChange={() => toggleTodo.mutate(todo)} />
        <span className={todo.completed ? styles.completed : undefined}>{todo.title}</span>
      </label>
      <button
        className={styles.delete}
        type="button"
        onClick={() => deleteTodo.mutate(todo)}
        disabled={deleteTodo.isPending}
        aria-label={`Delete "${todo.title}"`}
      >
        ✕
      </button>
    </li>
  );
}
