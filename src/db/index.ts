import "server-only";
import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import * as schema from "./schema";

type Banco = BetterSQLite3Database<typeof schema>;

// Guardado no globalThis para o hot reload não abrir uma conexão nova a cada mudança.
const global = globalThis as unknown as { __banco?: Banco };

function abrir(): Banco {
  const arquivo = process.env.BANCO_ARQUIVO ?? path.join(process.cwd(), "data", "ranking.db");
  fs.mkdirSync(path.dirname(arquivo), { recursive: true });

  const sqlite = new Database(arquivo);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");

  const db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
  return db;
}

export function getDb() {
  return (global.__banco ??= abrir());
}
