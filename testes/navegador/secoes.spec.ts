import type { Page } from "@playwright/test";
import { capas, expect, guardar, noBanco, test } from "./base";

const nomes = (page: Page) =>
  capas(page).evaluateAll((b) => b.map((e) => e.getAttribute("aria-label")!.split(",")[0]));
const topo = (page: Page) => page.getByRole("navigation", { name: "Principal" });
const opcoes = (page: Page) => page.getByLabel("O que entra").getByRole("option").allTextContents();

test("jogos ficam só em Jogos, e o link da página atual aparece marcado", async ({ page }) => {
  guardar({ tipo: "filme", titulo: "Duna", nota: 8.5 });
  guardar({ tipo: "serie", titulo: "Dark", nota: 9 });
  guardar({ titulo: "Celeste", nota: 9.2 });
  await page.goto("/filmes-e-series");
  await expect(page.getByText("2 títulos guardados")).toBeVisible();
  expect(await nomes(page)).toEqual(["Dark", "Duna"]);
  await expect(page.getByRole("button", { name: /^Jogos/ })).toHaveCount(0);
  await expect(topo(page).locator("[aria-current]")).toHaveText("Filmes e séries");

  await topo(page).getByRole("link", { name: "Jogos" }).click();
  await expect(page).toHaveURL("/jogos");
  await expect(page).toHaveTitle("Jogos | Créditos Finais");
  await expect(page.getByText("1 jogo", { exact: true })).toBeVisible();
  expect(await nomes(page)).toEqual(["Celeste"]);
  await expect(topo(page).locator("[aria-current]")).toHaveText("Jogos");
});

test("os platinados têm uma fileira no alto e continuam em Todos os jogos", async ({ page }) => {
  guardar({ titulo: "Hades", nota: 9, cem: true });
  guardar({ titulo: "Elden Ring", nota: 10 });
  guardar({ titulo: "Celeste", nota: 9.2, cem: true });
  guardar({ titulo: "Stardew Valley", nota: 8 });
  await page.goto("/jogos");
  await expect(page.getByText("4 jogos, 2 platinados")).toBeVisible();

  await page.getByLabel("Ordenar por").selectOption("Maior nota");
  expect(await nomes(page)).toEqual(["Elden Ring", "Celeste", "Hades", "Stardew Valley"]);
  const fileira = page
    .getByRole("region", { name: "Platinados" })
    .getByRole("listitem")
    .getByRole("link");
  await expect(fileira).toHaveCount(2);
  await expect(fileira.first()).toHaveAccessibleName("Celeste, nota 9,2, platinado");

  // Platinar põe o jogo na fileira, sem tirar da grade.
  await capas(page).filter({ hasText: "Elden" }).click();
  await page.getByRole("button", { name: "Editar" }).click();
  await page.getByLabel("Platinei este jogo").check();
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await page.getByRole("link", { name: "Voltar para Jogos" }).click();
  await expect(fileira).toHaveCount(3);
  await expect(capas(page)).toHaveCount(4);
  await expect(page.getByText("4 jogos, 3 platinados")).toBeVisible();
});

test("em Filmes e séries só dá para escolher entre os dois", async ({ page }) => {
  guardar({ tipo: "filme", titulo: "Duna" });
  await page.goto("/filmes-e-series");
  await page.getByRole("button", { name: "Séries 0" }).click();
  await expect(page.getByText("Nenhum item combina com: séries.")).toBeVisible();
  await page.getByRole("button", { name: "Adicionar", exact: true }).click();
  const janela = page.getByRole("dialog", { name: "Adicionar filme ou série" });
  await expect(janela.getByRole("radio")).toHaveCount(2);
  await expect(janela.getByRole("radio", { name: "Série" })).toBeChecked();
});

test("cada página sugere o que entra na lista e mostra só as que servem", async ({ page }) => {
  for (const [nome, filtro] of [
    ["Melhores filmes", "filme"],
    ["Platinados", "jogo100"],
    ["De tudo", "tudo"],
  ]) {
    noBanco("insert into listas (nome, filtro) values (?, ?)", nome, filtro);
  }
  const listas = page.getByRole("complementary", { name: "Tier lists" }).getByRole("link");
  const abrir = () => page.getByRole("button", { name: "Nova tier list" }).click();

  await page.goto("/filmes-e-series");
  await expect(listas).toHaveCount(2);
  await expect(listas.filter({ hasText: "Platinados" })).toHaveCount(0);
  await abrir();
  expect(await opcoes(page)).toEqual(["Só filmes", "Só séries", "Filmes, séries e jogos"]);

  await page.goto("/jogos");
  await expect(listas).toHaveCount(2);
  await expect(listas.filter({ hasText: "Melhores filmes" })).toHaveCount(0);
  await abrir();
  expect(await opcoes(page)).toEqual(["Só jogos platinados", "Só jogos", "Filmes, séries e jogos"]);

  await page.goto("/tier-lists");
  await expect(page.getByText("3 listas")).toBeVisible();
  await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(3);
  await abrir();
  expect(await opcoes(page)).toHaveLength(5);

  await page.getByLabel("Nome").fill("Nova");
  await page.getByRole("button", { name: "Criar tier list" }).click();
  await expect(page.getByRole("heading", { name: "Nova" })).toBeVisible();
  // Dentro de uma lista, o link do topo continua marcado.
  await expect(topo(page).locator("[aria-current]")).toHaveText("Tier lists");
  await page.getByRole("link", { name: "Todas as tier lists" }).click();
  await expect(page.getByText("4 listas")).toBeVisible();
});

test("os exemplos de jogos não trazem filmes", async ({ page }) => {
  await page.goto("/jogos");
  await page.getByRole("button", { name: "Ver com exemplos" }).click();
  await expect(page.getByRole("button", { name: /^Remover exemplos/ })).toBeVisible();
  expect(noBanco("select distinct tipo from itens")).toEqual([{ tipo: "jogo" }]);
});

test("o topo e as páginas cabem em uma janela estreita", async ({ page }) => {
  // Uma fileira maior que a tela não pode alargar a página.
  for (let i = 1; i <= 12; i++) guardar({ titulo: `Jogo ${i}`, nota: 8, cem: true });
  for (const width of [375, 700, 1024]) {
    await page.setViewportSize({ width, height: 800 });
    for (const endereco of ["/", "/filmes-e-series", "/jogos", "/tier-lists"]) {
      await page.goto(endereco);
      // A página chega aos poucos: medir antes da fileira não provaria nada.
      if (endereco === "/jogos") {
        await expect(page.getByRole("region", { name: "Platinados" })).toBeVisible();
      }
      const sobra = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(sobra, `${endereco} com ${width}`).toBe(0);
    }
  }
});
