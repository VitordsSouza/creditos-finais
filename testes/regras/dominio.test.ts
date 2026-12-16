import { expect, test } from "vitest";
import {
  FILTROS,
  enderecoDoItem,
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

test("o endereço de um item é a página do seu tipo, com a ficha aberta", () => {
  expect(TIPOS.map((tipo) => enderecoDoItem({ id: 7, tipo }))).toEqual([
    "/filmes-e-series?item=7",
    "/filmes-e-series?item=7",
    "/jogos?item=7",
  ]);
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
  expect(resumoDaSecao("jogos", itens(2, 1))).toBe("2 jogos, 1 completado 100%");
  expect(resumoDaSecao("jogos", itens(5, 3))).toBe("5 jogos, 3 completados 100%");
});
