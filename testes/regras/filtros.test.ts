import { expect, test } from "vitest";
import type { Item } from "@/db/schema";
import { decadasDe, FAIXAS_DE_NOTA, GRUPOS, lerOrdem, ORDENS, type Ordem } from "@/lib/filtros";

const item = (id: number, dados: Partial<Item>) =>
  ({ id, titulo: "", ano: null, nota: null, concluidoEm: null, ...dados }) as Item;

test("cada nota cai em uma faixa só, inclusive nos limites", () => {
  const faixas = (nota: number | null) =>
    FAIXAS_DE_NOTA.filter((f) => f.passa({ nota })).map((f) => f.valor);
  expect([10, 9, 8.9, 7, 6.9, 0, null].map(faixas)).toEqual([
    ["9"],
    ["9"],
    ["7"],
    ["7"],
    ["0"],
    ["0"],
    ["sem"],
  ]);
});

test("as décadas saem da coleção, e quem não tem ano fica fora de todas", () => {
  const decadas = decadasDe([{ ano: 1999 }, { ano: 2020 }, { ano: null }, { ano: 1990 }]);
  expect(decadas.map((d) => d.nome)).toEqual(["Anos 2020", "Anos 1990"]);
  expect(decadas.map((d) => d.passa({ ano: 1999 }))).toEqual([false, true]);
  expect(decadas.some((d) => d.passa({ ano: null }))).toBe(false);
});

test("em jogos, todo item está em Platinados ou em Sem platina, nunca nos dois", () => {
  for (const completou100 of [true, false]) {
    expect(GRUPOS.jogos.filter((g) => g.passa({ tipo: "jogo", completou100 }))).toHaveLength(1);
  }
});

test("cada ordem deixa no fim o que não tem a informação", () => {
  const itens = [
    item(1, { titulo: "Zodíaco", ano: 2007, nota: 0, concluidoEm: "2024-05-01" }),
    item(2, { titulo: "Ágora" }),
    item(3, { titulo: "Bacurau", ano: 2019, nota: 9, concluidoEm: "2023-12-31" }),
  ];
  const ids = (ordem: Ordem) => itens.toSorted(ORDENS[ordem].comparar).map((i) => i.id);
  expect(ids("recentes")).toEqual([3, 2, 1]);
  expect(ids("terminados")).toEqual([1, 3, 2]);
  expect(ids("nota")).toEqual([3, 1, 2]);
  expect(ids("lancamento")).toEqual([3, 1, 2]);
  expect(ids("titulo")).toEqual([2, 3, 1]);
});

test("uma ordem guardada que não existe volta para a de sempre", () => {
  expect(lerOrdem("titulo")).toBe("titulo");
  expect([undefined, "", "toString", "qualquer"].map(lerOrdem)).toEqual(Array(4).fill("recentes"));
});
