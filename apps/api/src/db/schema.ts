import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

/**
 * Database tables are described in TypeScript.
 * drizzle-kit turns this into SQL migrations, and Drizzle uses it to type queries.
 */
export const todos = sqliteTable("todos", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  completed: integer("completed", { mode: "boolean" }).notNull().default(false),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

/** Row type as returned by SELECT queries. */
export type TodoRow = typeof todos.$inferSelect;
