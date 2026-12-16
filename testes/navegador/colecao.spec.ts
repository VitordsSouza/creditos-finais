import type { Page } from "@playwright/test";
import { capas, expect, guardar, noBanco, test } from "./base";

const sugestoes = (page: Page) =>
  page.getByRole("listbox", { name: "Sugestões do TMDB" }).getByRole("option");

test.describe("sem chave de busca", () => {
  test.use({ erroEsperado: /status of 502/ });

  test("adiciona à mão e continua lá depois de recarregar", async ({ page }) => {
    await page.goto("/jogos");
    await expect(page.getByRole("heading", { name: "Nenhum jogo ainda" })).toBeVisible();

    await page.getByRole("button", { name: "Adicionar", exact: true }).click();
    const janela = page.getByRole("dialog", { name: "Adicionar jogo" });
    await expect(janela.getByRole("radio")).toHaveCount(0);
    await janela.getByRole("combobox", { name: "Título" }).fill("Celeste");
    await expect(janela.getByRole("status")).toContainText("falta a credencial do IGDB");
    await janela.getByLabel("Ano").fill("2018");
    await janela.getByRole("spinbutton", { name: "Nota" }).fill("9.5");
    await janela.getByLabel("Completei 100% deste jogo").check();
    await janela.getByRole("button", { name: "Adicionar", exact: true }).click();

    await expect(janela).toBeHidden();
    await expect(page.getByText("1 jogo, 1 completado 100%")).toBeVisible();
    await page.reload();
    await expect(capas(page)).toHaveAccessibleName("Celeste, nota 9,5, completado 100%");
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
  await page.route("https://capa.test/**", (rota) =>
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
  await expect(page.getByLabel("Link da capa")).toHaveValue("https://capa.test/2.jpg");
  await expect(sugestoes(page)).toHaveCount(0);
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
  await titulo.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
});

test("edita a nota e exclui só depois de confirmar", async ({ page }) => {
  guardar({ titulo: "Celeste", nota: 8 });
  await page.goto("/jogos");

  await page.getByRole("button", { name: "Editar" }).click();
  await page.getByRole("spinbutton", { name: "Nota" }).fill("10");
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(capas(page)).toHaveAccessibleName("Celeste, nota 10,0");

  await page.getByRole("button", { name: "Editar" }).click();
  await page.getByRole("button", { name: "Excluir" }).click();
  expect(noBanco("select id from itens")).toHaveLength(1);
  await page.getByRole("button", { name: "Confirmar exclusão" }).click();
  await expect(page.getByRole("heading", { name: "Nenhum jogo ainda" })).toBeVisible();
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

  // O filtro e a ficha aberta ficam no endereço.
  await capas(page).filter({ hasText: "Duna" }).click();
  await expect(page).toHaveURL("/filmes-e-series?tipo=filme&item=2");
  await page.reload();
  await expect(capas(page)).toHaveCount(3);
  await expect(page.getByRole("region", { name: "Ficha de Duna" })).toBeVisible();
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
