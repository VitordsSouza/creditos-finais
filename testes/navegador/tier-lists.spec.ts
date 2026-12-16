import type { Page } from "@playwright/test";
import { expect, guardar, noBanco, test } from "./base";

const posicoes = () =>
  noBanco(
    "select titulo, tier, ordem from posicoes join itens on itens.id = item_id order by tier, ordem",
  );

const capa = (page: Page, titulo: string) =>
  page.getByRole("button", { name: titulo, exact: true });
const faixa = (page: Page, tier: string) => page.getByRole("region", { name: `Tier ${tier}` });

test.describe("com três jogos 100% e um filme", () => {
  test.beforeEach(async ({ page }) => {
    guardar({ titulo: "Hades", nota: 9, cem: true });
    guardar({ titulo: "Celeste", nota: 7, cem: true });
    guardar({ titulo: "Hollow Knight", nota: 8, cem: true });
    guardar({ tipo: "filme", titulo: "Duna", nota: 10 });

    await page.goto("/tier-lists");
    await page.getByRole("button", { name: "Nova tier list" }).click();
    await page.getByLabel("Nome").fill("Meus 100%");
    await page.getByLabel("O que entra").selectOption("Só jogos 100%");
    await page.getByRole("button", { name: "Criar tier list" }).click();
    await expect(page.getByRole("heading", { name: "Meus 100%" })).toBeVisible();
  });

  test("classifica em sequência pelas letras, sem mudar as notas", async ({ page }) => {
    await expect(capa(page, "Duna")).toHaveCount(0);
    await capa(page, "Hollow Knight").focus();
    await page.keyboard.press("s");
    await expect(capa(page, "Celeste")).toBeFocused();
    await page.keyboard.press("a");
    await expect(capa(page, "Hades")).toBeFocused();
    await page.keyboard.press("s");

    const esperado = [
      { titulo: "Celeste", tier: "A", ordem: 0 },
      { titulo: "Hollow Knight", tier: "S", ordem: 0 },
      { titulo: "Hades", tier: "S", ordem: 1 },
    ];
    await expect.poll(posicoes).toEqual(esperado);
    await page.reload();
    await expect(faixa(page, "S").getByRole("listitem")).toHaveCount(2);
    expect(noBanco("select nota from itens order by id")).toEqual(
      [9, 7, 8, 10].map((nota) => ({ nota })),
    );
  });

  test("classifica, reordena e tira pelos botões", async ({ page }) => {
    const mover = (titulo: string) => page.getByRole("group", { name: `Mover ${titulo}` });
    await capa(page, "Hades").click();
    await mover("Hades").getByRole("button", { name: "Tier B" }).click();
    await capa(page, "Celeste").click();
    await mover("Celeste").getByRole("button", { name: "Tier B" }).click();

    await capa(page, "Celeste").click();
    await mover("Celeste").getByRole("button", { name: "Antes" }).click();
    await expect.poll(posicoes).toEqual([
      { titulo: "Celeste", tier: "B", ordem: 0 },
      { titulo: "Hades", tier: "B", ordem: 1 },
    ]);
    await mover("Celeste").getByRole("button", { name: "Tirar" }).click();
    await expect.poll(posicoes).toEqual([{ titulo: "Hades", tier: "B", ordem: 0 }]);
  });

  test("arrasta com o mouse para uma faixa", async ({ page }) => {
    const origem = (await capa(page, "Celeste").boundingBox())!;
    const destino = (await faixa(page, "C").getByRole("list").boundingBox())!;
    await page.mouse.move(origem.x + 20, origem.y + 20);
    await page.mouse.down();
    await page.mouse.move(origem.x + 40, origem.y + 40, { steps: 4 });
    await page.mouse.move(destino.x + 60, destino.y + 40, { steps: 12 });
    await page.mouse.up();

    await expect(faixa(page, "C").getByRole("button", { name: "Celeste" })).toBeVisible();
    await expect.poll(posicoes).toEqual([{ titulo: "Celeste", tier: "C", ordem: 0 }]);
  });

  test.describe("com o servidor falhando", () => {
    test.use({ erroEsperado: /status of 500/ });

    test("avisa quando a mudança não foi salva", async ({ page }) => {
      await page.route("**/tier-lists/*", (rota) =>
        rota.request().method() === "POST" ? rota.fulfill({ status: 500 }) : rota.fallback(),
      );
      await capa(page, "Hades").focus();
      await page.keyboard.press("s");
      await expect(page.getByRole("alert").filter({ hasText: "não foi salva" })).toBeVisible();
      expect(posicoes()).toEqual([]);
    });
  });

  test("excluir a lista pede confirmação, volta para as listas e mantém os itens", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Excluir lista" }).click();
    await page.getByRole("button", { name: "Confirmar exclusão" }).click();
    await expect(page.getByText("Nenhuma lista criada")).toBeVisible();
    expect(noBanco("select id from listas")).toEqual([]);
    expect(noBanco("select id from itens")).toHaveLength(4);
  });
});
