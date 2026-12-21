import type { Page } from "@playwright/test";
import { abrirImdb } from "../imdb";
import { PORTA_DO_IMDB } from "./ambiente";
import { capas, expect, guardar, noBanco, test } from "./base";

const topo = (page: Page, titulo: string) => page.getByRole("region", { name: titulo });
const lado = (page: Page) => page.getByRole("complementary", { name: "Nas tier lists" });

/** O catálogo de mentira, baixado pelo rodapé como a pessoa faria. */
async function baixarCatalogo(page: Page) {
  const imdb = await abrirImdb({ porta: PORTA_DO_IMDB });
  try {
    await page.goto("/");
    const rodape = page.getByRole("contentinfo");
    await rodape.getByRole("button", { name: "Baixar (770 MB)" }).click();
    await expect(rodape.getByRole("button", { name: "Atualizar (770 MB)" })).toBeVisible();
  } finally {
    await imdb.fechar();
  }
}

function guardarDoCatalogo(titulo: string, codigo: string) {
  guardar({ tipo: codigo.startsWith("serie") ? "serie" : "filme", titulo, ano: 1972 });
  noBanco(
    "insert into vinculos (item_id, fonte, codigo) values ((select max(id) from itens), 'imdb', ?)",
    codigo,
  );
}

test("mostra o que o catálogo sabe, as tier lists e o link para o IMDb", async ({ page }) => {
  await baixarCatalogo(page);
  guardarDoCatalogo("O Poderoso Chefão", "filme/tt0068646");
  noBanco("insert into listas (nome, filtro) values ('Filmes', 'filme'), ('Tudo junto', 'tudo')");
  noBanco("insert into listas (nome, filtro) values ('Só jogos', 'jogo')");
  noBanco("insert into posicoes (lista_id, item_id, tier, ordem) values (1, 1, 'A', 0)");
  await page.goto("/filmes-e-series");
  await capas(page).click();

  await expect(page).toHaveURL("/item/1");
  const alto = topo(page, "O Poderoso Chefão");
  await expect(alto).toContainText("Título original: The Godfather");
  await expect(alto).toContainText("Filme de 1972 · 2 h 55 min");
  await expect(alto.getByRole("link", { name: "Ver no IMDb (abre em outra aba)" })).toHaveAttribute(
    "href",
    "https://www.imdb.com/title/tt0068646/",
  );
  await expect(page.getByRole("main")).toContainText("GênerosCrime, Drama");
  await expect(page.getByRole("main")).toContainText("A sinopse em português aparece com a chave");

  await expect(lado(page).getByRole("link", { name: "A Filmes" })).toHaveAttribute(
    "href",
    "/tier-lists/1",
  );
  await expect(lado(page)).toContainText("Falta classificar em:Tudo junto");
  await expect(lado(page)).not.toContainText("Só jogos");
});

test("sem nota, a escala aparece na ficha e a nota vai para o alto", async ({ page }) => {
  guardar({ titulo: "Celeste" });
  await page.goto("/item/1");
  await expect(topo(page, "Celeste")).toContainText("Sem nota");
  await page.getByRole("button", { name: "Nota 9", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Nota 9,0 guardada" })).toBeVisible();
  await expect(topo(page, "Celeste")).toContainText("Nota 9,0 de 10");
  expect(noBanco("select nota from itens")).toEqual([{ nota: 9 }]);
  // Continua na tela para corrigir.
  await page.getByRole("button", { name: "Nota 8", exact: true }).click();
  await expect(topo(page, "Celeste")).toContainText("Nota 8,0 de 10");
});

test("item à mão explica como trazer os dados, e comentário longo aparece inteiro", async ({
  page,
}) => {
  guardar({ titulo: "Jogo da infância", nota: 7, terminado: "2001-05-20" });
  const comentario = "Primeiro parágrafo.\n\n" + "Muito texto. ".repeat(80) + "Fim do comentário.";
  noBanco("update itens set comentario = ?", comentario);
  noBanco("insert into listas (nome, filtro) values ('Jogos', 'jogo')");
  await page.goto("/item/1");
  await expect(page.getByRole("main")).toContainText("Este item foi preenchido à mão");
  await expect(topo(page, "Jogo da infância").getByRole("link", { name: /Ver no/ })).toHaveCount(0);
  await expect(page.getByText("Fim do comentário.")).toBeVisible();
  await expect(page.getByText("Terminei em 20/05/2001")).toBeVisible();
  await expect(lado(page)).toContainText("Ainda não está classificado em nenhuma.");
});

test("pelo teclado, Editar vem logo depois do topo", async ({ page }) => {
  for (let i = 1; i <= 300; i++) guardar({ titulo: `Jogo ${i}`, nota: 5 });
  await page.goto("/item/150");
  const editar = page.getByRole("button", { name: "Editar" });
  for (let tabs = 1; tabs <= 15; tabs++) {
    await page.keyboard.press("Tab");
    if (await editar.evaluate((e) => e === document.activeElement)) return;
  }
  throw new Error("Editar ficou a mais de 15 Tabs do começo da página.");
});

test.describe("um item que não existe", () => {
  test("mostra a página de não encontrado", async ({ page }) => {
    await page.goto("/item/999");
    await expect(page.getByText("O item ou a tier list pode ter sido excluído.")).toBeVisible();
  });
});
