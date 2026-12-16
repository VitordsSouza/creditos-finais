import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import Database from "better-sqlite3";
import { afterEach, beforeEach, expect, test } from "vitest";
import { abrirBanco } from "@/db";
import { itens } from "@/db/schema";
import { listar, restaurar } from "../../scripts/copias";

let raiz: string, banco: string, pasta: string;
const abertos: Database.Database[] = [];

beforeEach(() => {
  raiz = fs.mkdtempSync(path.join(os.tmpdir(), "creditos-finais-"));
  banco = path.join(raiz, "data", "ranking.db");
  pasta = path.join(raiz, "backups");
});
afterEach(() => {
  for (const db of abertos.splice(0)) db.close();
  fs.rmSync(raiz, { recursive: true, force: true });
});

function abrir() {
  const db = abrirBanco(banco, pasta);
  abertos.push((db as unknown as { $client: Database.Database }).$client);
  return db;
}

/** Um banco como a primeira versão do app deixava. */
function bancoAntigo(titulos: string[]) {
  fs.mkdirSync(path.dirname(banco), { recursive: true });
  const db = new Database(banco);
  db.exec(fs.readFileSync("drizzle/0000_inicial.sql", "utf8"));
  db.exec(
    "create table __drizzle_migrations (id integer primary key, hash text, created_at numeric)",
  );
  const { entries } = JSON.parse(fs.readFileSync("drizzle/meta/_journal.json", "utf8"));
  db.prepare("insert into __drizzle_migrations (hash, created_at) values ('', ?)").run(
    entries[0].when,
  );
  for (const t of titulos) {
    db.prepare("insert into itens (tipo, titulo, nota) values ('jogo', ?, 9.2)").run(t);
  }
  db.exec("insert into listas (nome) values ('Minha lista')");
  if (titulos.length) db.exec("insert into posicoes values (1, 1, 'S', 0)");
  db.close();
}

test("um banco novo nasce na versão atual, sem criar cópia", () => {
  expect(abrir().select().from(itens).all()).toEqual([]);
  expect(listar(pasta)).toEqual([]);
});

test("um banco antigo é atualizado sem perder nada, com uma cópia feita antes", () => {
  bancoAntigo(["Celeste", "Hades"]);
  const inicio = Math.floor(Date.now() / 1000) * 1000;
  const db = abrir();

  const salvos = db.select().from(itens).all();
  expect(salvos.map((i) => [i.id, i.titulo, i.nota])).toEqual([
    [1, "Celeste", 9.2],
    [2, "Hades", 9.2],
  ]);
  expect(salvos[0].criadoEm.getTime()).toBeGreaterThanOrEqual(inicio);
  expect(salvos[0].alteradoEm).toEqual(salvos[0].criadoEm);
  expect(db.query.posicoes.findMany().sync()).toHaveLength(1);

  const [copia] = listar(pasta);
  expect(copia.nome).toMatch(/^antes-de-atualizar-/);
  const antiga = new Database(path.join(pasta, copia.nome), { readonly: true });
  abertos.push(antiga);
  expect(antiga.prepare("select titulo from itens").pluck().all()).toEqual(["Celeste", "Hades"]);
  expect(antiga.prepare("select name from sqlite_master where name = 'vinculos'").get()).toBe(
    undefined,
  );
});

test("abrir de novo, já atualizado, não cria outra cópia", () => {
  bancoAntigo(["Celeste"]);
  abrir();
  abrir();
  expect(listar(pasta)).toHaveLength(1);
});

test("um banco antigo e vazio não gera cópia", () => {
  bancoAntigo([]);
  abrir();
  expect(listar(pasta)).toEqual([]);
});

test("uma cópia da versão antiga pode ser restaurada na nova", async () => {
  bancoAntigo(["Celeste"]);
  abrir();
  const [{ nome }] = listar(pasta);
  for (const db of abertos.splice(0)) db.close();
  fs.rmSync(path.dirname(banco), { recursive: true });

  await restaurar(banco, pasta, nome);
  expect(
    abrir()
      .select()
      .from(itens)
      .all()
      .map((i) => i.titulo),
  ).toEqual(["Celeste"]);
});
