import { expect, test } from "vitest";
import { formatarNota, passaNoFiltro } from "@/lib/dominio";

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
