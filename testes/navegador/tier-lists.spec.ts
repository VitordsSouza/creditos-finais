import type { Page } from "@playwright/test";
import fs from "node:fs";
import { expect, guardar, noBanco, test } from "./base";

const posicoes = () =>
  noBanco(
    "select titulo, tier, ordem from posicoes join itens on itens.id = item_id order by tier, ordem",
  );

const capa = (page: Page, titulo: string) =>
  page.getByRole("button", { name: titulo, exact: true });
const faixa = (page: Page, tier: string) =>
  page.getByRole("region", { name: `Categoria ${tier}`, exact: true });

test.describe("com três jogos platinados e um filme", () => {
  test.beforeEach(async ({ page }) => {
    guardar({ titulo: "Hades", nota: 9, cem: true });
    guardar({ titulo: "Celeste", nota: 7, cem: true });
    guardar({ titulo: "Hollow Knight", nota: 8, cem: true });
    guardar({ tipo: "filme", titulo: "Duna", nota: 10 });

    await page.goto("/tier-lists");
    await page.getByRole("button", { name: "Nova tier list" }).click();
    await page.getByLabel("Nome").fill("Meus 100%");
    await page.getByLabel("O que entra").selectOption("Só jogos platinados");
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
    await mover("Hades").getByRole("button", { name: "Categoria B" }).click();
    await capa(page, "Celeste").click();
    await mover("Celeste").getByRole("button", { name: "Categoria B" }).click();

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

  test("a fila diz quanto falta, procura pelo título e segue a ordem escolhida", async ({
    page,
  }) => {
    await expect(page.getByText("Só jogos platinados · 0 de 3 classificados")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Não classificados · faltam 3" })).toBeVisible();
    const fila = page.getByRole("region", { name: /Não classificados/ });

    await page.getByRole("searchbox", { name: "Procurar na fila" }).fill("HOLLOW");
    await expect(fila.getByRole("listitem")).toHaveCount(1);
    await page.getByRole("searchbox", { name: "Procurar na fila" }).fill("nada disso");
    await expect(fila.getByRole("status")).toHaveText("Nada na fila com esse nome.");
    await page.getByRole("searchbox", { name: "Procurar na fila" }).fill("");

    // Na ordem por nota, a próxima capa a receber a vez é a de nota logo abaixo.
    await page.getByRole("combobox", { name: "Ordem da fila" }).selectOption("Maior nota");
    await capa(page, "Hades").focus();
    await page.keyboard.press("s");
    await expect(capa(page, "Hollow Knight")).toBeFocused();
    await expect(page.getByRole("heading", { name: "Não classificados · faltam 2" })).toBeVisible();
    await expect(page.getByText("Só jogos platinados · 1 de 3 classificados")).toBeVisible();
  });

  test("editar a lista muda o nome e o que entra", async ({ page }) => {
    await capa(page, "Hades").focus();
    await page.keyboard.press("a");
    await expect.poll(posicoes).toHaveLength(1);
    await page.getByRole("button", { name: "Editar lista" }).click();
    const janela = page.getByRole("dialog", { name: "Editar lista" });
    await expect(janela.getByLabel("Nome", { exact: true })).toHaveValue("Meus 100%");
    await janela.getByLabel("Nome", { exact: true }).fill("Tudo que terminei");
    await janela.getByLabel("O que entra").selectOption("Filmes, séries e jogos");
    await janela.getByRole("button", { name: "Salvar" }).click();
    await expect(janela).toBeHidden();
    await expect(page.getByRole("heading", { name: "Tudo que terminei" })).toBeVisible();
    await expect(capa(page, "Duna")).toBeVisible();
    await expect(faixa(page, "A").getByRole("button", { name: "Hades" })).toBeVisible();
  });

  test("as categorias mudam de nome, de ordem e de quantidade", async ({ page }) => {
    // Hollow Knight vai para S, Celeste para A e Hades para B.
    await capa(page, "Hollow Knight").focus();
    for (const letra of "sab") await page.keyboard.press(letra);
    await expect.poll(posicoes).toHaveLength(3);

    await page.getByRole("button", { name: "Editar lista" }).click();
    const janela = page.getByRole("dialog", { name: "Editar lista" });
    const nomes = janela.getByRole("textbox", { name: /^Nome da categoria/ });
    const salvar = janela.getByRole("button", { name: "Salvar" });
    await expect(nomes).toHaveCount(7);
    await nomes.first().fill("O melhor");
    await janela.getByRole("button", { name: "Descer O melhor" }).click();
    await expect(nomes.nth(1)).toHaveValue("O melhor");
    await expect(janela.getByRole("button", { name: "Descer O melhor" })).toBeFocused();
    await janela.getByRole("button", { name: "Subir O melhor" }).click();
    await expect(nomes.first()).toBeFocused();
    for (const letra of "FED") {
      await janela.getByRole("button", { name: `Remover ${letra}` }).click();
    }
    await expect(janela.getByText(/^Ao salvar/)).toHaveCount(0);
    await janela.getByRole("button", { name: "Remover B" }).click();
    await expect(janela.getByText("Ao salvar, 1 item volta para")).toBeVisible();

    await janela.getByRole("button", { name: "Adicionar categoria" }).click();
    await expect(nomes).toHaveCount(4);
    await expect(nomes.last()).toBeFocused();
    await salvar.click();
    await expect(janela.getByRole("alert")).toHaveText("Escreva um nome ou remova a categoria.");
    await expect(nomes.last()).toBeFocused();
    await nomes.last().fill("Nunca mais");
    await expect(janela.getByRole("alert")).toHaveCount(0);
    await salvar.click();
    await expect(janela).toBeHidden();

    await expect(page.getByRole("region", { name: /^Categoria/ })).toHaveCount(4);
    await expect(faixa(page, "O melhor").getByRole("button", { name: "Hollow" })).toBeVisible();
    await expect(faixa(page, "A").getByRole("button", { name: "Celeste" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Não classificados · faltam 1" })).toBeVisible();

    // Com nomes livres, o número classifica, e o botão mostra o nome.
    await capa(page, "Hades").focus();
    await page.keyboard.press("4");
    await expect(faixa(page, "Nunca mais").getByRole("button", { name: "Hades" })).toBeVisible();
    await page
      .getByRole("group", { name: "Mover Hades" })
      .getByRole("button", { name: "Categoria O melhor" })
      .click();
    await expect(faixa(page, "O melhor").getByRole("listitem")).toHaveCount(2);
    await page.reload();
    await expect(faixa(page, "O melhor").getByRole("listitem")).toHaveCount(2);

    await capa(page, "Hades").focus();
    const baixado = page.waitForEvent("download");
    await page.getByRole("button", { name: "Baixar imagem" }).click();
    expect((await baixado).suggestedFilename()).toBe("meus-100.png");

    await page.goto("/item/1");
    await expect(page.getByRole("link", { name: "O melhor Meus 100%" })).toBeVisible();
  });

  test("baixa a imagem da lista em PNG", async ({ page }) => {
    await capa(page, "Hades").focus();
    await page.keyboard.press("s");
    await expect.poll(posicoes).toHaveLength(1);
    const baixado = page.waitForEvent("download");
    await page.getByRole("button", { name: "Baixar imagem" }).click();
    const arquivo = await baixado;
    expect(arquivo.suggestedFilename()).toBe("meus-100.png");
    const png = fs.readFileSync(await arquivo.path());
    expect(png.subarray(1, 4).toString()).toBe("PNG");
    // Largura e altura ficam no começo do arquivo.
    expect(png.readUInt32BE(16)).toBe(1200);
    expect(png.readUInt32BE(20)).toBeGreaterThan(600);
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

test.describe("criar uma lista quando o servidor falha", () => {
  test.use({ erroEsperado: /ERR_FAILED|Failed to fetch/ });

  test("avisa e não perde o que foi escrito", async ({ page }) => {
    await page.goto("/tier-lists");
    await page.getByRole("button", { name: "Nova tier list" }).click();
    await page.getByLabel("Nome").fill("Para rever");
    await page.getByLabel("O que entra").selectOption("Só filmes");
    await page.route("**/*", (rota) =>
      rota.request().method() === "POST" ? rota.abort() : rota.fallback(),
    );
    await page.getByRole("button", { name: "Criar tier list" }).click();
    const janela = page.getByRole("dialog", { name: "Nova tier list" });
    await expect(janela.getByRole("alert")).toContainText("A lista não foi criada.");
    await expect(janela.getByLabel("Nome", { exact: true })).toHaveValue("Para rever");
    await expect(janela.getByLabel("O que entra")).toHaveValue("filme");

    await page.unroute("**/*");
    await janela.getByRole("button", { name: "Criar tier list" }).click();
    await expect(page.getByRole("heading", { name: "Para rever" })).toBeVisible();
  });
});

test("no celular, uma lista longa não faz a página rolar para o lado", async ({ page }) => {
  for (let i = 1; i <= 60; i++) guardar({ titulo: `Jogo ${i}` });
  noBanco("insert into listas (nome, filtro) values ('Jogos', 'jogo')");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/tier-lists/1");
  await expect(capa(page, "Jogo 1")).toBeVisible();
  await capa(page, "Jogo 60").focus();
  for (let i = 0; i < 20; i++) await page.keyboard.press("b");
  await expect(faixa(page, "B").getByRole("listitem")).toHaveCount(20);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
