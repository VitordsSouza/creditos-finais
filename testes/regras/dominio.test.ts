import { expect, test } from "vitest";
import {
  categoriaDaTecla,
  CATEGORIAS_INICIAIS,
  FILTROS,
  FILTROS_DA_SECAO,
  formatarNota,
  passaNoFiltro,
  resumoDaSecao,
  SECOES,
  TIPOS,
  TIPOS_DA_SECAO,
  trocouDeTitulo,
} from "@/lib/dominio";

test("formata a nota em português, com uma casa", () => {
  expect(formatarNota(9.5)).toBe("9,5");
  expect(formatarNota(8)).toBe("8,0");
  expect(formatarNota(10)).toBe("10,0");
});

test("nota zero é diferente de sem nota", () => {
  expect(formatarNota(0)).toBe("0,0");
  expect(formatarNota(null)).toBe("–");
});

test("a tecla acha a categoria pela letra ou pelo número, contando de cima", () => {
  const nomeDe = (nomes: string[], tecla: string) =>
    categoriaDaTecla(
      nomes.map((nome) => ({ codigo: nome, nome })),
      tecla,
    )?.nome;
  expect(categoriaDaTecla(CATEGORIAS_INICIAIS, "s")?.codigo).toBe("S");
  expect(categoriaDaTecla(CATEGORIAS_INICIAIS, "2")?.codigo).toBe("A");
  expect(categoriaDaTecla(CATEGORIAS_INICIAIS, "9")).toBeUndefined();
  expect(categoriaDaTecla(CATEGORIAS_INICIAIS, "Enter")).toBeUndefined();
  expect(nomeDe(["O melhor", "Bom"], "1")).toBe("O melhor");
  expect(nomeDe(["O melhor", "Bom"], "b")).toBeUndefined();
  expect(nomeDe([..."abcdefghij"], "0")).toBe("j");
  // O nome vem antes da posição: em uma lista de 5 a 1, a tecla 5 é a categoria "5".
  expect(nomeDe([..."54321"], "5")).toBe("5");
});

test("cada filtro deixa passar só o que promete", () => {
  const filme = { tipo: "filme", completou100: false } as const;
  const jogo = { tipo: "jogo", completou100: false } as const;
  const jogo100 = { tipo: "jogo", completou100: true } as const;

  expect([filme, jogo, jogo100].map((i) => passaNoFiltro(i, "tudo"))).toEqual([true, true, true]);
  expect([filme, jogo, jogo100].map((i) => passaNoFiltro(i, "filme"))).toEqual([
    true,
    false,
    false,
  ]);
  expect([filme, jogo, jogo100].map((i) => passaNoFiltro(i, "jogo"))).toEqual([false, true, true]);
  expect([filme, jogo, jogo100].map((i) => passaNoFiltro(i, "jogo100"))).toEqual([
    false,
    false,
    true,
  ]);
});

test("corrigir o título não é trocar de obra; apagar ou escrever por cima é", () => {
  expect(trocouDeTitulo("Duna: Parte 2", "Duna: Parte Dois")).toBe(false);
  expect(trocouDeTitulo("Duna", "A Duna")).toBe(false);
  expect(trocouDeTitulo("Duna", "Dun")).toBe(false);
  expect(trocouDeTitulo("Duna", "")).toBe(true);
  expect(trocouDeTitulo("Duna", "D")).toBe(true);
  expect(trocouDeTitulo("Duna", "Hades")).toBe(true);
});

test("cada tipo mora em uma página só, e nenhum fica de fora", () => {
  expect(SECOES.flatMap((s) => TIPOS_DA_SECAO[s]).sort()).toEqual([...TIPOS].sort());
});

test("cada página mostra as listas que podem receber os seus itens, e só elas", () => {
  for (const secao of SECOES) {
    const itens = TIPOS_DA_SECAO[secao].flatMap((tipo) => [
      { tipo, completou100: false },
      { tipo, completou100: tipo === "jogo" },
    ]);
    const servem = FILTROS.filter((f) => itens.some((i) => passaNoFiltro(i, f)));
    expect([...FILTROS_DA_SECAO[secao]].sort(), secao).toEqual([...servem].sort());
  }
});

test("o resumo da página conta em português", () => {
  const itens = (total: number, cem = 0) =>
    Array.from({ length: total }, (_, i) => ({ completou100: i < cem }));
  expect([0, 1, 7].map((n) => resumoDaSecao("filmesESeries", itens(n)))).toEqual([
    "Nenhum título guardado",
    "1 título guardado",
    "7 títulos guardados",
  ]);
  expect(resumoDaSecao("jogos", itens(0))).toBe("Nenhum jogo guardado");
  expect(resumoDaSecao("jogos", itens(1))).toBe("1 jogo");
  expect(resumoDaSecao("jogos", itens(2, 1))).toBe("2 jogos, 1 platinado");
  expect(resumoDaSecao("jogos", itens(5, 3))).toBe("5 jogos, 3 platinados");
});
