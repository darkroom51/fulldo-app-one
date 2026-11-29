import { TodoForm } from "./components/TodoForm";
import { TodoList } from "./components/TodoList";
import styles from "./App.module.css";

export function App() {
  return (
    <main className={styles.app}>
      <h1 className={styles.title}>Fulldo</h1>
      <TodoForm />
      <TodoList />
    </main>
  );
}
