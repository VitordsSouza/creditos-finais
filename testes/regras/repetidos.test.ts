import { expect, test } from "vitest";
import type { Vinculo } from "@/lib/dominio";
import { acharRepetido } from "@/lib/repetidos";

const duna84 = {
  id: 1,
  tipo: "filme" as const,
  titulo: "Duna",
  ano: 1984,
  exemplo: false,
  vinculos: [{ fonte: "tmdb", codigo: "movie/841" }] as Vinculo[],
};
const pokemon = {
  id: 2,
  tipo: "jogo" as const,
  titulo: "Pokémon: Red",
  ano: null,
  exemplo: false,
  vinculos: [] as Vinculo[],
};
const colecao = [duna84, pokemon];
const novo = { id: null, tipo: "filme" as const, titulo: "Duna", ano: null, vinculo: null };

test("ignora maiúsculas, acentos, espaços e pontuação", () => {
  const achado = acharRepetido({ ...novo, tipo: "jogo", titulo: " pokemon RED" }, colecao);
  expect(achado).toEqual({ item: pokemon, certeza: false });
});

test("anos diferentes são obras diferentes; sem um dos anos, fica a dúvida", () => {
  expect(acharRepetido({ ...novo, ano: 2021 }, colecao)).toBeNull();
  expect(acharRepetido({ ...novo, ano: 1984 }, colecao)?.item).toBe(duna84);
  expect(acharRepetido(novo, colecao)?.item).toBe(duna84);
});

test("tipos diferentes não se confundem", () => {
  expect(acharRepetido({ ...novo, tipo: "serie" }, colecao)).toBeNull();
});

test("o código decide: igual é certeza, diferente na mesma fonte afasta a dúvida", () => {
  const com = (codigo: string) => ({
    ...novo,
    titulo: "Dune",
    vinculo: { fonte: "tmdb" as const, codigo },
  });
  expect(acharRepetido(com("movie/841"), colecao)).toEqual({ item: duna84, certeza: true });
  expect(acharRepetido({ ...com("movie/1"), titulo: "Duna" }, colecao)).toBeNull();
});

test("itens de exemplo não contam", () => {
  expect(acharRepetido(novo, [{ ...duna84, exemplo: true }])).toBeNull();
});

test("ao editar, o item não é repetido de si mesmo, e título igual não incomoda", () => {
  const vinculo = duna84.vinculos[0];
  expect(acharRepetido({ ...novo, id: 1, vinculo }, colecao)).toBeNull();
  expect(acharRepetido({ ...novo, id: 2 }, colecao)).toBeNull();
  expect(acharRepetido({ ...novo, id: 2, vinculo }, colecao)?.certeza).toBe(true);
});

test("títulos só de símbolos ou em outra escrita são comparados como são", () => {
  const simbolos = { ...pokemon, titulo: "???" };
  expect(acharRepetido({ ...novo, tipo: "jogo", titulo: "!!!" }, [simbolos])).toBeNull();
  expect(acharRepetido({ ...novo, tipo: "jogo", titulo: "???" }, [simbolos])).not.toBeNull();
  const coreano = { ...duna84, titulo: "기생충", ano: null, vinculos: [] };
  expect(acharRepetido({ ...novo, titulo: "기생충" }, [coreano])).not.toBeNull();
});
