import { expect, test } from "vitest";
import { nomeDoArquivo } from "@/lib/imagem-da-lista";

test("o arquivo leva o nome da lista, sem acentos nem espaços", () => {
  expect(nomeDoArquivo("Melhores de todos os tempos")).toBe("melhores-de-todos-os-tempos.png");
  expect(nomeDoArquivo("  Ação & Ficção: 2025! ")).toBe("acao-ficcao-2025.png");
  expect(nomeDoArquivo("???")).toBe("tier-list.png");
});
