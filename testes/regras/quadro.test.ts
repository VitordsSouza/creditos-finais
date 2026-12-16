import { expect, test } from "vitest";
import { areaDe, deslocar, montarEstado, mover, vizinhoDe, type Estado } from "@/lib/quadro";

const estado: Estado = { S: [1, 2, 3], A: [4], B: [], C: [], D: [], E: [], F: [], fila: [5, 6] };
const todos = (e: Estado) => Object.values(e).flat().sort();

test("quem não tem posição salva começa na fila, na ordem da coleção", () => {
  const posicoes = { S: [2], A: [], B: [], C: [], D: [], E: [], F: [9] };
  expect(montarEstado(posicoes, [3, 2, 9, 1]).fila).toEqual([3, 1]);
});

test("acha a área pelo item ou pelo nome da própria área", () => {
  expect(areaDe(estado, 4)).toBe("A");
  expect(areaDe(estado, "fila")).toBe("fila");
  expect(areaDe(estado, 99)).toBeUndefined();
});

test("mover entra no fim ou na posição pedida, sem perder nem repetir ninguém", () => {
  const noFim = mover(estado, 5, "S");
  expect(noFim.S).toEqual([1, 2, 3, 5]);
  expect(noFim.fila).toEqual([6]);
  expect(mover(estado, 5, "S", 1).S).toEqual([1, 5, 2, 3]);
  expect(todos(noFim)).toEqual(todos(estado));
});

test("mover não altera o estado anterior, que serve para cancelar um arraste", () => {
  mover(estado, 1, "F");
  expect(estado.S).toEqual([1, 2, 3]);
  expect(estado.F).toEqual([]);
});

test("mover um item que não existe não faz nada", () => {
  expect(mover(estado, 99, "S")).toBe(estado);
});

test("deslocar troca com o vizinho e para nas pontas", () => {
  expect(deslocar(estado, 2, 1).S).toEqual([1, 3, 2]);
  expect(deslocar(estado, 2, -1).S).toEqual([2, 1, 3]);
  expect(deslocar(estado, 1, -1)).toBe(estado);
  expect(deslocar(estado, 3, 1)).toBe(estado);
});

test("o próximo da vez é o seguinte; no fim, o anterior; sozinho, ninguém", () => {
  expect(vizinhoDe(estado, 1)).toBe(2);
  expect(vizinhoDe(estado, 3)).toBe(2);
  expect(vizinhoDe(estado, 4)).toBeUndefined();
});
