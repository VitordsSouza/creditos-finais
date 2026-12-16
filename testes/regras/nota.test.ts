import { expect, test } from "vitest";
import { aoMeioPonto, escreverNota, lerNota, notaPelaTecla } from "@/lib/nota";

test.each([
  ["8,5", 8.5],
  ["8.5", 8.5],
  ["0", 0],
  ["10", 10],
  ["10,0", 10],
  [" 7 ", 7],
  // Ainda escrevendo: a vírgula veio, o décimo não.
  ["9,", 9],
  ["", null],
  ["  ", null],
])("lê %j como %j", (texto, nota) => expect(lerNota(texto)).toBe(nota));

test.each(["85", "10,1", "11", "8,55", "-1", "1e1", "0x5", "oito", "8,5,5", ","])(
  "%j não é uma nota",
  (texto) => expect(lerNota(texto)).toBeUndefined(),
);

test("o que o app escreve, ele lê de volta, em todos os décimos", () => {
  for (let i = 0; i <= 100; i++) expect(lerNota(escreverNota(i / 10))).toBe(i / 10);
});

test("as setas andam um décimo, sem sobras de conta, e Page Up e Page Down, um inteiro", () => {
  expect(notaPelaTecla("ArrowUp", 8.1)).toBe(8.2);
  expect(notaPelaTecla("ArrowLeft", 0.3)).toBe(0.2);
  expect(notaPelaTecla("PageUp", 8.5)).toBe(9.5);
  expect(notaPelaTecla("PageDown", 8.5)).toBe(7.5);
  expect(notaPelaTecla("Home", 8.5)).toBe(0);
  expect(notaPelaTecla("End", 8.5)).toBe(10);
  expect(notaPelaTecla("a", 8.5)).toBeUndefined();
});

test("nunca passa dos limites, e sem nota parte do zero", () => {
  expect(notaPelaTecla("PageUp", 9.5)).toBe(10);
  expect(notaPelaTecla("ArrowDown", 0)).toBe(0);
  expect(notaPelaTecla("PageUp", null)).toBe(1);
});

test("o mouse para de meio em meio ponto", () => {
  expect([8.1, 8.2, 8.3, 8.7, 8.8, 10].map(aoMeioPonto)).toEqual([8, 8, 8.5, 8.5, 9, 10]);
});
