import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import Database from "better-sqlite3";
import { afterEach, beforeEach, expect, test } from "vitest";
import { copiar, listar, restaurar } from "../../scripts/copias";

let raiz: string, banco: string, pasta: string;

beforeEach(() => {
  raiz = fs.mkdtempSync(path.join(os.tmpdir(), "creditos-finais-"));
  banco = path.join(raiz, "data", "ranking.db");
  pasta = path.join(raiz, "backups");
});
afterEach(() => fs.rmSync(raiz, { recursive: true, force: true }));

function gravar(...titulos: string[]) {
  fs.mkdirSync(path.dirname(banco), { recursive: true });
  const db = new Database(banco);
  db.pragma("journal_mode = WAL");
  db.exec("create table if not exists itens (id integer primary key, titulo text)");
  db.exec("delete from itens");
  for (const t of titulos) db.prepare("insert into itens (titulo) values (?)").run(t);
  return db;
}

function titulos() {
  const db = new Database(banco, { readonly: true });
  const linhas = db.prepare("select titulo from itens order by id").pluck().all();
  db.close();
  return linhas;
}

test("um banco apagado volta inteiro pela cópia", async () => {
  gravar("Celeste", "Duna").close();
  expect((await copiar(banco, pasta)).itens).toBe(2);

  fs.rmSync(path.dirname(banco), { recursive: true });
  const { itens, anterior } = await restaurar(banco, pasta, "ultima");

  expect(itens).toBe(2);
  expect(anterior).toBeNull();
  expect(titulos()).toEqual(["Celeste", "Duna"]);
});

test("copia o que acabou de ser gravado, mesmo com o app aberto", async () => {
  const aberto = gravar("Celeste");
  aberto.prepare("insert into itens (titulo) values ('Hades')").run();
  expect((await copiar(banco, pasta)).itens).toBe(2);
  aberto.close();
  // Um arquivo só, fácil de levar para outro lugar.
  expect(fs.readdirSync(pasta)).toHaveLength(1);
});

test("restaura com o app aberto", async () => {
  const aberto = gravar("Certo");
  await copiar(banco, pasta);
  aberto.prepare("update itens set titulo = 'Errado'").run();
  await restaurar(banco, pasta, "ultima");
  expect(aberto.prepare("select titulo from itens").pluck().all()).toEqual(["Certo"]);
  aberto.close();
});

test("restaurar guarda a coleção atual, e 'ultima' não escolhe essa cópia automática", async () => {
  gravar("Antiga").close();
  await copiar(banco, pasta);
  gravar("Nova").close();

  const { anterior } = await restaurar(banco, pasta, "ultima");
  expect(titulos()).toEqual(["Antiga"]);
  await restaurar(banco, pasta, "ultima");
  expect(titulos()).toEqual(["Antiga"]);

  await restaurar(banco, pasta, path.basename(anterior!));
  expect(titulos()).toEqual(["Nova"]);
});

test("uma cópia estragada é recusada e a coleção atual não é tocada", async () => {
  gravar("Celeste").close();
  fs.mkdirSync(pasta);
  fs.writeFileSync(path.join(pasta, "colecao-estragada.db"), "isto não é um banco");
  await expect(restaurar(banco, pasta, "colecao-estragada.db")).rejects.toThrow("danificado");
  expect(titulos()).toEqual(["Celeste"]);
  expect(listar(pasta)).toHaveLength(1);
});

test("avisa quando não há o que copiar ou restaurar", async () => {
  await expect(copiar(banco, pasta)).rejects.toThrow("Ainda não há coleção");
  await expect(restaurar(banco, pasta, "ultima")).rejects.toThrow("não existe");
  await expect(restaurar(banco, pasta, "nada.db")).rejects.toThrow("não existe");
});
