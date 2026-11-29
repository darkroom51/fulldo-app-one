import path from "node:path";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import * as schema from "./schema.ts";

const MIGRATIONS_FOLDER = path.join(import.meta.dirname, "../../drizzle");

/**
 * Opens the database and applies any pending migrations.
 *
 * @param url `file:local.db` for a file on disk, or `:memory:` for a throwaway DB (tests).
 */
export async function createDb(url: string) {
  const db = drizzle({ connection: { url }, schema });
  await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
  return db;
}

export type Db = Awaited<ReturnType<typeof createDb>>;
