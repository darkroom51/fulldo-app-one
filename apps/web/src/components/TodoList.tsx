import { useTodos } from "../hooks/useTodos";
import { TodoItem } from "./TodoItem";
import styles from "./TodoList.module.css";

export function TodoList() {
  const { data: todos, isPending, isError, error } = useTodos();

  if (isPending) return <p className={styles.status}>Loading…</p>;
  if (isError) {
    return (
      <p className={styles.status} role="alert">
        Could not load todos: {error.message}
      </p>
    );
  }
  if (todos.length === 0)
    return <p className={styles.status}>Nothing to do. Add your first todo!</p>;

  const remaining = todos.filter((t) => !t.completed).length;

  return (
    <section>
      <ul className={styles.list} aria-label="Todos">
        {todos.map((todo) => (
          <TodoItem key={todo.id} todo={todo} />
        ))}
      </ul>
      <p className={styles.status}>
        {remaining} of {todos.length} left
      </p>
    </section>
  );
}
