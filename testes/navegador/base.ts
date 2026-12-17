import { test as base, expect, type Page } from "@playwright/test";
import Database from "better-sqlite3";
import fs from "node:fs";
import { BANCO_DE_TESTE, CATALOGO_DE_TESTE } from "./ambiente";

/** Roda um comando no banco de teste e devolve as linhas, se houver. */
export function noBanco(sql: string, ...valores: unknown[]) {
  const db = new Database(BANCO_DE_TESTE, { fileMustExist: true });
  try {
    const comando = db.prepare(sql);
    return comando.reader ? comando.all(...valores) : comando.run(...valores);
  } finally {
    db.close();
  }
}

export function guardar(item: {
  tipo?: string;
  titulo: string;
  ano?: number;
  nota?: number;
  cem?: boolean;
  terminado?: string;
}) {
  noBanco(
    `insert into itens (tipo, titulo, ano, nota, completou_100, concluido_em, criado_em, alterado_em)
     values (?, ?, ?, ?, ?, ?, 0, 0)`,
    item.tipo ?? "jogo",
    item.titulo,
    item.ano ?? null,
    item.nota ?? null,
    item.cem ? 1 : 0,
    item.terminado ?? null,
  );
}

/** As capas da coleção, na ordem da tela, como um leitor de tela as anuncia. */
export const capas = (page: Page) =>
  page.getByRole("main").getByRole("listitem").getByRole("button");

/** Cada teste começa com a coleção vazia e falha se a página registrar um erro não previsto. */
export const test = base.extend<{ erroEsperado: RegExp | null; limpo: void }>({
  /** Para os testes que provocam uma falha de propósito. */
  erroEsperado: [null, { option: true }],
  limpo: [
    async ({ page, erroEsperado }, usar) => {
      for (const tabela of ["vinculos", "posicoes", "listas", "itens", "sqlite_sequence"]) {
        noBanco(`delete from ${tabela}`);
      }
      fs.rmSync(CATALOGO_DE_TESTE, { force: true });
      const erros: string[] = [];
      page.on("pageerror", (e) => erros.push(e.message));
      page.on("console", (m) => {
        if (m.type() === "error") erros.push(m.text());
      });
      await usar();
      const inesperados = erros.filter((e) => !erroEsperado?.test(e));
      expect(inesperados, "erros no console da página").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
