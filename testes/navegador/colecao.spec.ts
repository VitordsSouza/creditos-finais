import type { Page } from "@playwright/test";
import { capas, expect, guardar, noBanco, test } from "./base";

const sugestoes = (page: Page) =>
  page.getByRole("listbox", { name: "Sugestões" }).getByRole("option");

test.describe("sem chave de busca", () => {
  test.use({ erroEsperado: /status of 502/ });

  test("adiciona à mão e continua lá depois de recarregar", async ({ page }) => {
    await page.goto("/jogos");
    await expect(
      page.getByRole("heading", { name: "Dê nota ao primeiro jogo que você jogou" }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Adicionar", exact: true }).click();
    const janela = page.getByRole("dialog", { name: "Adicionar jogo" });
    await expect(janela.getByRole("radio")).toHaveCount(0);
    await janela.getByRole("combobox", { name: "Título" }).fill("Celeste");
    await expect(janela.getByRole("status")).toContainText("falta a credencial do IGDB");
    await janela.getByLabel("Ano").fill("2018");
    await janela.getByRole("textbox", { name: "Nota" }).fill("9.5");
    await janela.getByLabel("Platinei este jogo").check();
    await janela.getByRole("button", { name: "Adicionar", exact: true }).click();

    await expect(janela).toBeHidden();
    await expect(page.getByText("1 jogo, 1 platinado")).toBeVisible();
    await page.reload();
    await expect(capas(page)).toHaveAccessibleName("Celeste, nota 9,5, platinado");
  });
});

test("a busca sugere, e escolher pelo teclado preenche ano e capa", async ({ page }) => {
  await page.route("**/api/buscar?*", (rota) => {
    const busca = new URL(rota.request().url()).searchParams;
    expect([busca.get("tipo"), busca.get("q")]).toEqual(["filme", "duna"]);
    const achado = { original: null, capaUrl: null, miniatura: null };
    return rota.fulfill({
      json: {
        resultados: [
          { ...achado, vinculo: { fonte: "tmdb", codigo: "movie/1" }, titulo: "Duna", ano: 2021 },
          {
            ...achado,
            vinculo: { fonte: "tmdb", codigo: "movie/2" },
            titulo: "Duna: Parte 2",
            ano: 2024,
            capaUrl: "https://capa.test/2.jpg",
          },
        ],
      },
    });
  });
  // O site é inventado: sem isto, o servidor tentaria baixar a capa dele e responderia 404.
  await page.route(/capa\.test|\/api\/capas\//, (rota) =>
    rota.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg"/>',
    }),
  );
  await page.goto("/filmes-e-series");
  await page.getByRole("button", { name: "Adicionar", exact: true }).click();

  const titulo = page.getByRole("combobox", { name: "Título" });
  await titulo.fill("duna");
  await expect(sugestoes(page)).toHaveCount(2);
  await titulo.press("ArrowDown");
  await titulo.press("ArrowDown");
  await titulo.press("Enter");

  await expect(titulo).toHaveValue("Duna: Parte 2");
  await expect(page.getByLabel("Ano")).toHaveValue("2024");
  await expect(sugestoes(page)).toHaveCount(0);
  // A nota é o próximo passo, e a capa escolhida está à vista.
  await expect(page.getByRole("textbox", { name: "Nota" })).toBeFocused();
  await expect(
    page.getByRole("dialog").locator('img[src="https://capa.test/2.jpg"]'),
  ).toBeVisible();
  await page.keyboard.type("8,5");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeHidden();
  expect(noBanco("select titulo, ano, nota, capa_url from itens")).toEqual([
    { titulo: "Duna: Parte 2", ano: 2024, nota: 8.5, capa_url: "https://capa.test/2.jpg" },
  ]);
  // O item novo fica escolhido.
  await expect(page).toHaveURL("/filmes-e-series?item=1");
});

test("Esc fecha só as sugestões e mantém o que foi digitado", async ({ page }) => {
  await page.route("**/api/buscar?*", (rota) =>
    rota.fulfill({
      json: {
        resultados: [
          {
            vinculo: { fonte: "tmdb", codigo: "movie/1" },
            titulo: "Duna",
            original: null,
            ano: 2021,
            capaUrl: null,
            miniatura: null,
          },
        ],
      },
    }),
  );
  await page.goto("/filmes-e-series");
  await page.getByRole("button", { name: "Adicionar", exact: true }).click();
  const titulo = page.getByRole("combobox", { name: "Título" });
  await titulo.fill("duna");
  await expect(sugestoes(page)).toBeVisible();

  await titulo.press("Escape");
  await expect(sugestoes(page)).toBeHidden();
  await expect(titulo).toHaveValue("duna");
  // Com algo escrito, o segundo Esc pergunta antes de descartar.
  await titulo.press("Escape");
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText("Fechar sem salvar?");
  await expect(page.getByRole("button", { name: "Continuar escrevendo" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog").getByRole("alert")).toHaveCount(0);
  await expect(titulo).toBeFocused();
  await expect(titulo).toHaveValue("duna");
  await titulo.press("Escape");
  await titulo.press("Escape");
  await page.getByRole("button", { name: "Fechar sem salvar" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
});

test("edita a nota, exclui com um clique e desfaz", async ({ page }) => {
  guardar({ titulo: "Celeste", nota: 8 });
  noBanco("insert into listas (nome, filtro) values ('Jogos', 'jogo')");
  noBanco("insert into posicoes (lista_id, item_id, tier, ordem) values (1, 1, 'S', 0)");
  await page.goto("/jogos");
  await capas(page).click();
  await expect(page).toHaveURL("/item/1");

  await page.getByRole("button", { name: "Editar" }).click();
  await page.getByRole("textbox", { name: "Nota" }).fill("10");
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.getByRole("region", { name: "Celeste" })).toContainText("Nota 10,0");

  // Excluir na ficha leva para a coleção, e o aviso vem junto.
  await page.getByRole("button", { name: "Editar" }).click();
  await page.getByRole("button", { name: "Excluir" }).click();
  await expect(page).toHaveURL("/jogos");
  await expect(
    page.getByRole("heading", { name: "Dê nota ao primeiro jogo que você jogou" }),
  ).toBeVisible();
  await expect(page.getByText("Você excluiu Celeste.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Desfazer" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(capas(page)).toHaveAccessibleName("Celeste, nota 10,0");
  await expect(capas(page)).toBeFocused();
  await expect(page.getByText("Você excluiu")).toHaveCount(0);
  expect(noBanco("select * from posicoes")).toEqual([
    { lista_id: 1, item_id: 1, tier: "S", ordem: 0 },
  ]);
});

test("o aviso de exclusão mostra só a última, e sai ao mudar de página", async ({ page }) => {
  for (const titulo of ["Hades", "Celeste"]) guardar({ titulo });
  await page.goto("/jogos");
  const aviso = page.getByRole("status").filter({ hasText: "Você excluiu" });
  for (const titulo of ["Celeste", "Hades"]) {
    await capas(page).filter({ hasText: titulo }).click();
    await page.getByRole("button", { name: "Editar" }).click();
    await page.getByRole("button", { name: "Excluir" }).click();
    await expect(aviso).toHaveCount(1);
    await expect(aviso).toContainText(`Você excluiu ${titulo}.`);
  }
  await page.getByRole("link", { name: "Filmes e séries" }).click();
  await expect(page).toHaveURL("/filmes-e-series");
  await expect(aviso).toHaveCount(0);
  await page.getByRole("link", { name: "Jogos" }).click();
  await expect(
    page.getByRole("heading", { name: "Dê nota ao primeiro jogo que você jogou" }),
  ).toBeVisible();
  await expect(aviso).toHaveCount(0);
});

test("um erro de preenchimento é explicado sem perder o que foi escrito", async ({ page }) => {
  await page.goto("/filmes-e-series");
  await page.getByRole("button", { name: "Adicionar", exact: true }).click();
  await page.getByRole("combobox", { name: "Título" }).fill("X");
  await page.getByLabel("Ano").fill("98");
  await page.getByLabel("Comentário").fill("Texto longo que não pode sumir");
  await page.getByRole("dialog").getByRole("button", { name: "Adicionar", exact: true }).click();

  await expect(page.getByRole("dialog").getByRole("alert")).toHaveText(
    "O ano precisa ter 4 dígitos.",
  );
  await expect(page.getByLabel("Comentário")).toHaveValue("Texto longo que não pode sumir");
});

test("filtra por tipo e ordena, com os sem nota no fim", async ({ page }) => {
  guardar({ tipo: "filme", titulo: "Ágora" });
  guardar({ tipo: "filme", titulo: "Duna", nota: 8.5 });
  guardar({ tipo: "serie", titulo: "Bastion", nota: 9 });
  guardar({ tipo: "filme", titulo: "Zodíaco", nota: 0 });
  await page.goto("/filmes-e-series");

  const titulos = async () =>
    (await capas(page).all()).length &&
    (await capas(page).evaluateAll((b) =>
      b.map((e) => e.getAttribute("aria-label")!.split(",")[0]),
    ));

  await page.getByLabel("Ordenar por").selectOption("Maior nota");
  expect(await titulos()).toEqual(["Bastion", "Duna", "Zodíaco", "Ágora"]);
  await page.getByLabel("Ordenar por").selectOption("Título");
  expect(await titulos()).toEqual(["Ágora", "Bastion", "Duna", "Zodíaco"]);
  await page.getByRole("button", { name: "Filmes 3" }).click();
  await expect(capas(page)).toHaveCount(3);
  expect(await titulos()).toEqual(["Ágora", "Duna", "Zodíaco"]);

  // Da ficha, voltar mantém o filtro e devolve o foco à capa de onde se saiu.
  await capas(page).filter({ hasText: "Duna" }).click();
  await expect(page).toHaveURL("/item/2");
  await page.getByRole("link", { name: "Voltar para Filmes e séries" }).click();
  await expect(page).toHaveURL("/filmes-e-series?tipo=filme&item=2");
  await expect(capas(page)).toHaveCount(3);
  await expect(capas(page).filter({ hasText: "Duna" })).toBeFocused();
  await page.reload();
  await expect(capas(page).filter({ hasText: "Duna" })).toBeFocused();
});

test("começa no escuro, e o modo claro continua depois de recarregar", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-modo", "escuro");
  await page.getByRole("button", { name: "Modo claro" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-modo", "claro");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-modo", "claro");
  await expect(page.getByRole("button", { name: "Modo escuro" })).toBeVisible();
});
