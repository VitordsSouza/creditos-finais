import type { Page } from "@playwright/test";
import { capas, expect, guardar, noBanco, test } from "./base";

const nomes = (page: Page) =>
  capas(page).evaluateAll((b) => b.map((e) => e.getAttribute("aria-label")!.split(",")[0]));
const nota = (page: Page) => page.getByRole("combobox", { name: "Filtrar por nota" });
const lancamento = (page: Page) => page.getByRole("combobox", { name: "Filtrar por lançamento" });
const ordem = (page: Page) => page.getByRole("combobox", { name: "Ordenar por" });
const main = (page: Page) => page.getByRole("main");

function guardarFilmes() {
  guardar({ tipo: "filme", titulo: "Matrix", ano: 1999, nota: 9.5, terminado: "2024-01-10" });
  guardar({ tipo: "filme", titulo: "Fargo", ano: 1996, nota: 8, terminado: "2025-03-02" });
  guardar({ tipo: "serie", titulo: "Friends", ano: 1994, nota: 9 });
  guardar({ tipo: "filme", titulo: "Parasita", ano: 2019, nota: 9.1 });
  guardar({ tipo: "serie", titulo: "Dark", ano: 2017 });
}

test("os filtros se combinam, ficam no endereço e saem juntos", async ({ page }) => {
  guardarFilmes();
  await page.goto("/filmes-e-series");
  expect(await lancamento(page).getByRole("option").allTextContents()).toEqual([
    "Qualquer ano",
    "Anos 2010",
    "Anos 1990",
  ]);

  await nota(page).selectOption("Nota 9 ou mais");
  await lancamento(page).selectOption("Anos 1990");
  await expect(main(page).getByRole("status")).toHaveText("2 de 5");
  // Os números dos botões contam só o que passa nos outros filtros.
  await page.getByRole("button", { name: "Filmes 1" }).click();
  await expect(capas(page)).toHaveCount(1);
  expect(await nomes(page)).toEqual(["Matrix"]);
  await expect(page).toHaveURL("/filmes-e-series?nota=9&decada=1990&tipo=filme");

  await page.reload();
  await expect(main(page).getByRole("status")).toHaveText("1 de 5");
  await expect.poll(() => nomes(page)).toEqual(["Matrix"]);

  await page.getByRole("button", { name: "Limpar filtros" }).click();
  await expect(capas(page)).toHaveCount(5);
  await expect(page).toHaveURL("/filmes-e-series");
  await expect(page.getByRole("button", { name: "Tudo 5" })).toBeFocused();
});

test("quando nada combina, diz o que está ligado e limpa pelo teclado", async ({ page }) => {
  guardarFilmes();
  await page.goto("/filmes-e-series?nota=sem&decada=1990");
  await expect(page.getByRole("heading", { name: "Nada com esses filtros" })).toBeVisible();
  await expect(page.getByText("Nenhum item combina com: sem nota, anos 1990.")).toBeVisible();
  await page.getByRole("button", { name: "Limpar filtros" }).press("Enter");
  await expect(capas(page)).toHaveCount(5);
  await expect(page.getByRole("button", { name: "Tudo 5" })).toBeFocused();
});

test("um filtro que não existe no endereço é ignorado", async ({ page }) => {
  guardarFilmes();
  await page.goto("/filmes-e-series?nota=77&decada=1890&tipo=jogo");
  await expect(capas(page)).toHaveCount(5);
});

test("a ordem fica guardada em cada página", async ({ page }) => {
  guardarFilmes();
  guardar({ titulo: "Hades" });
  await page.goto("/filmes-e-series");
  await ordem(page).selectOption("Terminados por último");
  expect(await nomes(page)).toEqual(["Fargo", "Matrix", "Dark", "Parasita", "Friends"]);
  await ordem(page).selectOption("Lançamento mais novo");
  const esperada = ["Parasita", "Dark", "Matrix", "Fargo", "Friends"];
  expect(await nomes(page)).toEqual(esperada);

  await page.reload();
  await expect(ordem(page)).toHaveValue("lancamento");
  await expect.poll(() => nomes(page)).toEqual(esperada);

  const ir = (nome: string) =>
    page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: nome }).click();
  await ir("Jogos");
  await expect(page).toHaveURL("/jogos");
  await expect(ordem(page)).toHaveValue("recentes");
  await ir("Tier lists");
  await expect(page).toHaveURL("/tier-lists");
  await page.getByRole("link", { name: "Créditos Finais" }).click();
  await expect(page).toHaveURL("/");
  await ir("Filmes e séries");
  await expect(page).toHaveURL("/filmes-e-series");
  await expect(ordem(page)).toHaveValue("lancamento");
  await expect.poll(() => nomes(page)).toEqual(esperada);
});

test("em Jogos, dá para ver só os platinados, e a fileira some com filtro ligado", async ({
  page,
}) => {
  guardar({ titulo: "Hades", nota: 9, cem: true });
  guardar({ titulo: "Elden Ring", nota: 10 });
  guardar({ titulo: "Celeste", nota: 6, cem: true });
  await page.goto("/jogos");
  const grupos = main(page).getByRole("heading", { level: 2, name: /Todos os jogos|Platinados/ });
  await expect(grupos).toHaveText(["Platinados · 2", "Todos os jogos"]);

  await page.getByRole("button", { name: "Sem platina 1" }).click();
  await expect(capas(page)).toHaveCount(1);
  expect(await nomes(page)).toEqual(["Elden Ring"]);
  await expect(grupos).toHaveCount(0);

  await page.getByRole("button", { name: "Platinados 2" }).click();
  await expect(capas(page)).toHaveCount(2);
  expect(await nomes(page)).toEqual(["Celeste", "Hades"]);
  await expect(grupos).toHaveCount(0);

  await page.getByRole("button", { name: "Tudo 3" }).click();
  await nota(page).selectOption("Nota abaixo de 7");
  await expect(capas(page)).toHaveCount(1);
  expect(await nomes(page)).toEqual(["Celeste"]);
  await expect(grupos).toHaveCount(0);
});

test("um item novo aparece mesmo com filtros ligados", async ({ page }) => {
  guardarFilmes();
  await page.route("**/api/buscar?*", (rota) => rota.fulfill({ json: { resultados: [] } }));
  await page.goto("/filmes-e-series?tipo=filme&nota=9&decada=1990");
  await page.getByRole("button", { name: "Adicionar", exact: true }).click();
  await page.getByRole("combobox", { name: "Título" }).fill("Oldboy");
  await page.getByRole("dialog").getByRole("button", { name: "Adicionar", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page).toHaveURL("/filmes-e-series?tipo=filme&item=6");
  await expect(capas(page).filter({ hasText: "Oldboy" })).toBeFocused();
});

test("com 500 itens, a barra fica à vista e não cobre o item escolhido", async ({ page }) => {
  for (let i = 1; i <= 500; i++) {
    noBanco(
      "insert into itens (tipo, titulo, ano, criado_em, alterado_em) values ('filme', ?, 2000, 0, 0)",
      `Filme ${i}`,
    );
  }
  for (const width of [1024, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/filmes-e-series?decada=2000");
    await expect(capas(page)).toHaveCount(500);
    await page.evaluate(() => window.scrollTo(0, 9000));
    await expect(nota(page)).toBeInViewport();
    await page.goto("/filmes-e-series?decada=2000&item=250");
    const escolhido = page.locator('[data-item="250"]');
    await expect(escolhido).toBeInViewport();
    await expect(escolhido).toBeFocused();
    // Voltar a ele pelo teclado rola de baixo para cima, o caso em que a barra poderia cobrir.
    await page.waitForTimeout(800);
    await page.evaluate(() => {
      (document.activeElement as HTMLElement).blur();
      window.scrollBy(0, 900);
    });
    await escolhido.focus();
    const fimDaBarra = (await page.getByRole("button", { name: "Limpar filtros" }).boundingBox())!;
    const item = (await escolhido.boundingBox())!;
    expect(item.y, `com ${width}`).toBeGreaterThanOrEqual(fimDaBarra.y + fimDaBarra.height);
  }
});

test.describe("primeiro uso", () => {
  test.use({ erroEsperado: /status of 502/ });

  test("sem itens não há filtros, e dá para cadastrar em sequência", async ({ page }) => {
    await page.goto("/filmes-e-series");
    await expect(page.getByRole("button", { name: "Adicionar o primeiro" })).toBeVisible();
    await expect(ordem(page)).toHaveCount(0);
    await expect(page.getByRole("region", { name: "Catálogo de filmes e séries" })).toBeVisible();

    await page.getByRole("button", { name: "Adicionar o primeiro" }).click();
    const janela = page.getByRole("dialog", { name: "Adicionar filme ou série" });
    await janela.getByRole("combobox", { name: "Título" }).fill("Matrix");
    await janela.getByRole("button", { name: "Adicionar e continuar" }).click();
    // A página atrás deixou de estar vazia, e a janela continua aberta.
    await expect(janela.getByText("Matrix entrou na sua coleção.")).toBeVisible();
    await expect(ordem(page)).toHaveCount(1);
    await expect(janela).toBeVisible();
  });

  test("em Jogos, não fala do catálogo", async ({ page }) => {
    await page.goto("/jogos");
    await expect(page.getByRole("button", { name: "Adicionar jogo" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Catálogo de filmes e séries" })).toHaveCount(0);
  });
});
