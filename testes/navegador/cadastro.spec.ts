import type { Page } from "@playwright/test";
import { capas, expect, guardar, noBanco, test } from "./base";

const janela = (page: Page) => page.getByRole("dialog");
const titulo = (page: Page) => page.getByRole("combobox", { name: "Título" });
const nota = (page: Page) => page.getByRole("textbox", { name: "Nota" });
const regua = (page: Page) => page.getByRole("slider", { name: "Ajustar nota" });

async function abrir(page: Page, endereco = "/jogos") {
  await page.route("**/api/buscar?*", (rota) => rota.fulfill({ json: { resultados: [] } }));
  await page.goto(endereco);
  await page.getByRole("button", { name: "Adicionar", exact: true }).click();
}

/** Clica na régua em cima de um valor, contando a folga de meio marcador em cada ponta. */
async function clicarNaRegua(page: Page, valor: number, altura: "trilha" | "numeros" = "trilha") {
  const caixa = (await regua(page).boundingBox())!;
  const x = caixa.x + 10 + (valor / 10) * (caixa.width - 20);
  await page.mouse.click(x, altura === "trilha" ? caixa.y + 22 : caixa.y + caixa.height - 8);
}

test("a nota aceita vírgula e ponto, e a roda do mouse não mexe nela", async ({ page }) => {
  await abrir(page);
  for (const [escrito, lido] of [
    ["8,5", "8,5"],
    ["8.5", "8,5"],
  ]) {
    await nota(page).click();
    await nota(page).press("ControlOrMeta+a");
    await page.keyboard.type(escrito);
    await expect(nota(page)).toHaveValue(escrito);
    await expect(regua(page)).toHaveAttribute("aria-valuetext", lido);
  }
  await nota(page).hover();
  await page.mouse.wheel(0, 300);
  await page.mouse.wheel(0, -300);
  await expect(nota(page)).toHaveValue("8.5");

  await titulo(page).fill("Celeste");
  await nota(page).press("Enter");
  await expect(janela(page)).toBeHidden();
  expect(noBanco("select nota from itens")).toEqual([{ nota: 8.5 }]);
});

test("na régua, o mouse anda de meio em meio e o teclado, de décimo em décimo", async ({
  page,
}) => {
  await abrir(page);
  await expect(regua(page)).toHaveAttribute("aria-valuetext", "Sem nota");

  await clicarNaRegua(page, 7.2);
  await expect(nota(page)).toHaveValue("7");
  await clicarNaRegua(page, 8.4);
  await expect(nota(page)).toHaveValue("8,5");
  // Os números embaixo também valem.
  await clicarNaRegua(page, 3, "numeros");
  await expect(nota(page)).toHaveValue("3");
  await clicarNaRegua(page, 10, "numeros");
  await expect(nota(page)).toHaveValue("10");

  await regua(page).press("ArrowLeft");
  await expect(nota(page)).toHaveValue("9,9");
  await regua(page).press("PageDown");
  await expect(nota(page)).toHaveValue("8,9");
  await nota(page).press("ArrowUp");
  await expect(nota(page)).toHaveValue("9");

  await nota(page).fill("");
  await expect(regua(page)).toHaveAttribute("aria-valuetext", "Sem nota");
  // Sem nota a régua já está no 0, mas clicar ali dá nota zero.
  await clicarNaRegua(page, 0);
  await expect(nota(page)).toHaveValue("0");
});

test("arrastar a régua também para de meio em meio", async ({ page }) => {
  await abrir(page);
  const caixa = (await regua(page).boundingBox())!;
  const x = (v: number) => caixa.x + 10 + (v / 10) * (caixa.width - 20);
  await page.mouse.move(x(5), caixa.y + 22);
  await page.mouse.down();
  for (const v of [5.3, 6.1, 7.4, 8.6]) {
    await page.mouse.move(x(v), caixa.y + 22);
    expect(Number((await nota(page).inputValue()).replace(",", ".")) % 0.5).toBe(0);
  }
  await page.mouse.up();
  await expect(nota(page)).toHaveValue("8,5");
});

test("adiciona vários sem fechar a janela, e o último fica escolhido", async ({ page }) => {
  await abrir(page, "/filmes-e-series?tipo=filme");
  const continuar = page.getByRole("button", { name: "Adicionar e continuar" });
  await janela(page).getByText("Série", { exact: true }).click();
  for (const [nome, valor] of [
    ["Dark", "9"],
    ["Ruptura", "8,8"],
  ]) {
    await titulo(page).fill(nome);
    await nota(page).fill(valor);
    await continuar.click();
    await expect(janela(page).getByText(`${nome} entrou na sua coleção.`)).toBeVisible();
    await expect(titulo(page)).toBeFocused();
    await expect(titulo(page)).toHaveValue("");
    await expect(nota(page)).toHaveValue("");
    await expect(janela(page).getByRole("radio", { name: "Série" })).toBeChecked();
  }
  expect(noBanco("select tipo, titulo, nota from itens order by id")).toEqual([
    { tipo: "serie", titulo: "Dark", nota: 9 },
    { tipo: "serie", titulo: "Ruptura", nota: 8.8 },
  ]);

  // Nada novo foi escrito, então fecha direto. O filtro de filmes esconderia a série, então sai.
  await page.keyboard.press("Escape");
  await expect(janela(page)).toBeHidden();
  await expect(page).toHaveURL("/filmes-e-series?item=2");
  await expect(capas(page).filter({ hasText: "Ruptura" })).toBeFocused();
  await expect(capas(page)).toHaveCount(2);
});

test("adicionar mesmo assim não esquece o pedido de continuar", async ({ page }) => {
  guardar({ titulo: "Celeste" });
  await abrir(page);
  await titulo(page).fill("Celeste");
  await page.getByRole("button", { name: "Adicionar e continuar" }).click();
  await page.getByRole("button", { name: "Adicionar mesmo assim" }).click();
  await expect(janela(page).getByText("Celeste entrou na sua coleção.")).toBeVisible();
  expect(noBanco("select id from itens")).toHaveLength(2);
});

test("fechar pergunta só quando algo mudou", async ({ page }) => {
  guardar({ titulo: "Celeste", nota: 8 });
  await page.goto("/item/1");
  const fechar = janela(page).getByRole("button", { name: "Fechar", exact: true });
  await page.getByRole("button", { name: "Editar" }).click();
  await fechar.click();
  await expect(janela(page)).toBeHidden();

  await page.getByRole("button", { name: "Editar" }).click();
  await page.getByLabel("Comentário").fill("Difícil e justo");
  await fechar.click();
  await page.getByRole("button", { name: "Continuar escrevendo" }).click();
  await expect(page.getByLabel("Comentário")).toHaveValue("Difícil e justo");
  // Esc muitas vezes seguidas nunca descarta sozinho.
  for (let i = 0; i < 5; i++) await page.keyboard.press("Escape");
  await expect(janela(page)).toBeVisible();
  await expect(page.getByLabel("Comentário")).toHaveValue("Difícil e justo");
});

test("Hoje preenche a data deste computador, e o link da capa só aparece quando pedido", async ({
  page,
}) => {
  await abrir(page);
  await titulo(page).fill("Celeste");
  await expect(page.getByLabel("Terminei em, se terminou")).toHaveValue("");
  await page.getByRole("button", { name: "Hoje" }).click();
  const hoje = await page.evaluate(() => {
    const d = new Date();
    const dois = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
  });
  await expect(page.getByLabel("Terminei em, se terminou")).toHaveValue(hoje);

  await expect(page.getByLabel("Link da capa")).toHaveCount(0);
  await page.getByRole("button", { name: "Trocar capa" }).click();
  await expect(page.getByLabel("Link da capa")).toBeFocused();
  await page.keyboard.type("nada");
  await janela(page).getByRole("button", { name: "Adicionar", exact: true }).click();
  await expect(janela(page).getByRole("alert")).toContainText("precisa começar com http");
  await page.getByLabel("Link da capa").fill("");
  await janela(page).getByRole("button", { name: "Adicionar", exact: true }).click();
  await expect(janela(page)).toBeHidden();
  expect(noBanco("select concluido_em, capa_url from itens")).toEqual([
    { concluido_em: hoje, capa_url: null },
  ]);
});

test("avisa quando o link da capa não abre uma imagem", async ({ page }) => {
  await page.route("https://exemplo.test/**", (rota) =>
    rota.request().url().endsWith(".svg")
      ? rota.fulfill({
          contentType: "image/svg+xml",
          body: '<svg xmlns="http://www.w3.org/2000/svg" width="2" height="3"/>',
        })
      : rota.fulfill({ contentType: "text/html", body: "<p>Uma galeria</p>" }),
  );
  const aviso = janela(page).getByText("Este link não abre uma imagem.");
  await abrir(page);
  await titulo(page).fill("Celeste");
  await page.getByRole("button", { name: "Trocar capa" }).click();
  await page.getByLabel("Link da capa").fill("https://exemplo.test/galeria?p=1");
  await expect(aviso).toBeVisible();

  await page.getByLabel("Link da capa").fill("https://exemplo.test/capa.svg");
  await expect(aviso).toBeHidden();
  await expect(janela(page).locator("img")).toHaveJSProperty("naturalWidth", 2);
});

test.describe("com o servidor fora do ar", () => {
  test.use({ erroEsperado: /ERR_FAILED|Failed to fetch/ });

  test("desfazer que falha avisa, e dá para tentar de novo", async ({ page }) => {
    guardar({ titulo: "Celeste" });
    await page.goto("/item/1");
    await page.getByRole("button", { name: "Editar" }).click();
    await page.getByRole("button", { name: "Excluir" }).click();
    await expect(page).toHaveURL("/jogos");
    await page.route("**/*", (rota) =>
      rota.request().method() === "POST" ? rota.abort() : rota.fallback(),
    );
    const desfazer = page.getByRole("button", { name: "Desfazer" });
    await desfazer.click();
    await expect(page.getByText("Não foi possível desfazer.")).toBeVisible();
    await page.unroute("**/*");
    await desfazer.click();
    await expect(capas(page)).toHaveCount(1);
  });
});
