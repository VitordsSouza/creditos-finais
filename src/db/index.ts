import "server-only";
import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { arquivoDoBanco, nomeDeCopia, pastaDeCopias } from "./arquivo";
import * as schema from "./schema";

type Banco = BetterSQLite3Database<typeof schema> & { $client: Database.Database };

// Guardado no globalThis para o hot reload não abrir uma conexão nova a cada mudança.
const global = globalThis as unknown as { __banco?: Banco; __versao?: number };

const MIGRACOES = { migrationsFolder: path.join(process.cwd(), "drizzle") };

/** Se o banco tem itens e está em uma versão anterior, guarda uma cópia antes de ele mudar. */
function copiarAntesDeAtualizar(sqlite: Database.Database, pasta: string) {
  const existe = sqlite.prepare("select 1 from sqlite_master where name = ?").pluck();
  if (!existe.get("itens") || !existe.get("__drizzle_migrations")) return;

  const atual = sqlite.prepare("select max(created_at) from __drizzle_migrations").pluck().get();
  const atrasado = readMigrationFiles(MIGRACOES).some((m) => m.folderMillis > Number(atual));
  if (!atrasado || !sqlite.prepare("select 1 from itens").get()) return;

  fs.mkdirSync(pasta, { recursive: true });
  sqlite.prepare("vacuum into ?").run(path.join(pasta, nomeDeCopia("antes-de-atualizar")));
}

export function abrirBanco(arquivo: string, copias: string): Banco {
  fs.mkdirSync(path.dirname(arquivo), { recursive: true });

  const sqlite = new Database(arquivo);
  try {
    sqlite.pragma("journal_mode = WAL");
    sqlite.pragma("foreign_keys = ON");
    copiarAntesDeAtualizar(sqlite, copias);

    const db = drizzle(sqlite, { schema });
    migrate(db, MIGRACOES);
    return db;
  } catch (erro) {
    // Sem isto, cada nova tentativa deixaria mais uma conexão aberta.
    sqlite.close();
    throw erro;
  }
}

let versao: number | undefined;

export function getDb() {
  // Se o app for atualizado enquanto está aberto, o banco também precisa ser: sem isto, as páginas
  // falhavam até alguém reiniciar.
  versao ??= readMigrationFiles(MIGRACOES).at(-1)!.folderMillis;
  if (!global.__banco || global.__versao !== versao) {
    const anterior = global.__banco;
    global.__banco = abrirBanco(arquivoDoBanco(), pastaDeCopias());
    global.__versao = versao;
    anterior?.$client.close();
  }
  return global.__banco;
}
