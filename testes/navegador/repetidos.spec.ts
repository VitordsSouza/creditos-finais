import type { Page } from "@playwright/test";
import { capas, expect, guardar, noBanco, test } from "./base";

const janela = (page: Page) => page.getByRole("dialog");
const titulo = (page: Page) => page.getByRole("combobox", { name: "Título" });
const botao = (page: Page, name: string) => janela(page).getByRole("button", { name, exact: true });

/** A busca responde sempre com estes filmes, sem sair deste computador. */
async function buscaResponde(
  page: Page,
  ...filmes: [codigo: string, titulo: string, ano: number][]
) {
  await page.route("**/api/buscar?*", (rota) =>
    rota.fulfill({
      json: {
        resultados: filmes.map(([codigo, titulo, ano]) => ({
          vinculo: { fonte: "tmdb", codigo },
          titulo,
          ano,
          original: null,
          capaUrl: null,
          miniatura: null,
        })),
      },
    }),
  );
}

async function escolher(page: Page, busca: string, opcao: string) {
  await titulo(page).fill(busca);
  await janela(page).getByRole("option", { name: opcao }).click();
}

test("o mesmo filme é avisado na escolha, e dá para abrir o que já existe", async ({ page }) => {
  await buscaResponde(page, ["movie/2", "Duna: Parte 2", 2024]);
  await page.goto("/");
  await page.getByRole("button", { name: "Adicionar item" }).click();
  await escolher(page, "duna", "Duna: Parte 2");
  await janela(page).getByRole("spinbutton", { name: "Nota" }).fill("8.5");
  await botao(page, "Adicionar").click();
  await expect(janela(page)).toBeHidden();
  expect(noBanco("select * from vinculos")).toEqual([
    { item_id: 1, fonte: "tmdb", codigo: "movie/2" },
  ]);

  await page.getByRole("button", { name: "Adicionar item" }).click();
  await escolher(page, "duna", "Duna: Parte 2");
  const aviso = janela(page).getByRole("alert");
  await expect(aviso).toContainText("Duna: Parte 2 já está na sua coleção");
  await expect(aviso).toContainText("Filme de 2024, nota 8,5");
  await expect(botao(page, "Adicionar")).toBeHidden();
  await expect(botao(page, "Adicionar mesmo assim")).toBeHidden();

  // Enter no campo também não passa.
  await titulo(page).press("Enter");
  await aviso.getByRole("button", { name: "Abrir o que já tenho" }).click();
  await expect(page.getByRole("dialog", { name: "Editar item" })).toBeVisible();
  await expect(janela(page).getByRole("spinbutton", { name: "Nota" })).toHaveValue("8.5");
  expect(noBanco("select id from itens")).toHaveLength(1);
});

test("só o título igual pergunta, com o foco no aviso, e aceita mesmo assim", async ({ page }) => {
  await buscaResponde(page);
  guardar({ titulo: "Celeste", nota: 9.2 });
  await page.goto("/");
  await page.getByRole("button", { name: "Adicionar item" }).click();
  await janela(page).getByText("Jogo", { exact: true }).click();
  await titulo(page).fill("celeste");
  await expect(janela(page).getByRole("alert")).toHaveCount(0);
  await botao(page, "Adicionar").click();

  const aviso = janela(page).getByRole("alert");
  await expect(aviso).toContainText("Você já tem um jogo com o título Celeste");
  await expect(aviso).toBeFocused();
  expect(noBanco("select id from itens")).toHaveLength(1);

  await botao(page, "Adicionar mesmo assim").click();
  await expect(janela(page)).toBeHidden();
  await expect(capas(page)).toHaveCount(2);
});

test("mudar o título depois do aviso volta ao normal", async ({ page }) => {
  await buscaResponde(page);
  guardar({ titulo: "Celeste" });
  await page.goto("/");
  await page.getByRole("button", { name: "Adicionar item" }).click();
  await janela(page).getByText("Jogo", { exact: true }).click();
  await titulo(page).fill("Celeste");
  await botao(page, "Adicionar").click();
  await titulo(page).fill("Celeste 64");
  await expect(janela(page).getByRole("alert")).toHaveCount(0);
  await botao(page, "Adicionar").click();
  await expect(capas(page)).toHaveCount(2);
});

test("o vínculo sobrevive a uma correção do título, mas não a outro título por cima", async ({
  page,
}) => {
  await buscaResponde(page, ["movie/1", "Dune", 2021]);
  await page.goto("/");
  await page.getByRole("button", { name: "Adicionar item" }).click();
  await escolher(page, "dune", "Dune");
  await titulo(page).press("End");
  await page.keyboard.type(" (2021)");
  await botao(page, "Adicionar").click();
  await expect(janela(page)).toBeHidden();
  expect(noBanco("select codigo from vinculos")).toEqual([{ codigo: "movie/1" }]);

  await page.getByRole("button", { name: "Editar" }).click();
  await titulo(page).press("ControlOrMeta+a");
  await page.keyboard.type("Duelo");
  await botao(page, "Salvar").click();
  await expect(janela(page)).toBeHidden();
  expect(noBanco("select codigo from vinculos")).toEqual([]);
});

test("um item que entrou por outra aba é recusado, e o aviso aparece em seguida", async ({
  page,
}) => {
  await buscaResponde(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Adicionar item" }).click();
  await janela(page).getByText("Jogo", { exact: true }).click();
  await titulo(page).fill("Celeste");
  guardar({ titulo: "Celeste" });
  await botao(page, "Adicionar").click();
  await expect(janela(page).getByText("Celeste já está na sua coleção.")).toBeVisible();

  await botao(page, "Adicionar").click();
  await expect(janela(page).getByText("Você já tem um jogo com o título Celeste")).toBeVisible();
  expect(noBanco("select id from itens")).toHaveLength(1);
});
