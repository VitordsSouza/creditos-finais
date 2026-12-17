import type { Page } from "@playwright/test";
import { abrirImdb } from "../imdb";
import { PORTA_DO_IMDB } from "./ambiente";
import { capas, expect, noBanco, test } from "./base";

const janela = (page: Page) => page.getByRole("dialog");
const oferta = (page: Page) =>
  janela(page).getByRole("region", { name: "Catálogo de filmes e séries" });
const titulo = (page: Page) => page.getByRole("combobox", { name: "Título" });
const sugestoes = (page: Page) =>
  page.getByRole("listbox", { name: "Sugestões" }).getByRole("option");
const CAPA = "https://capa.test/1.jpg";

let imdb: Awaited<ReturnType<typeof abrirImdb>>;
/** Quando não é nulo, os arquivos só são entregues depois de chamar soltar(). */
let segurar: Promise<void> | null = null;
let soltar = () => {};

test.beforeEach(async ({ page }) => {
  segurar = null;
  imdb = await abrirImdb({
    porta: PORTA_DO_IMDB,
    interferir: (pedido, resposta, corpo) => {
      if (!segurar || pedido.method === "HEAD") return false;
      void segurar.then(() => {
        resposta.writeHead(200, { "Content-Length": corpo.length });
        resposta.end(corpo);
      });
      return true;
    },
  });
  await page.route("**/capa.test/*", (rota) => rota.fulfill({ status: 404 }));
});
test.afterEach(() => imdb.fechar());

async function abrir(page: Page) {
  await page.goto("/filmes-e-series");
  await page.getByRole("button", { name: "Adicionar", exact: true }).click();
}
async function baixar(page: Page) {
  await oferta(page).getByRole("button", { name: "Baixar catálogo" }).click();
  await expect(oferta(page)).toHaveCount(0);
}

test.describe("sem catálogo", () => {
  // Procurar antes de ter o catálogo é recusado pelo servidor, com a explicação na tela.
  test.use({ erroEsperado: /502/ });

  test("baixa na janela de adicionar, e a busca começa a funcionar", async ({ page }) => {
    segurar = new Promise((pronto) => (soltar = pronto));
    await abrir(page);
    await titulo(page).fill("poderoso chefao");
    await expect(janela(page).getByText("A busca precisa do catálogo.")).toBeVisible();

    await oferta(page).getByRole("button", { name: "Baixar catálogo" }).click();
    await expect(oferta(page).getByRole("progressbar")).toBeVisible();
    // O app não para: dá para fechar, mudar de página e ver o andamento no rodapé.
    await page.reload();
    await expect(page.getByRole("contentinfo").getByRole("progressbar")).toBeVisible();
    await page.getByRole("button", { name: "Adicionar", exact: true }).click();
    await titulo(page).fill("poderoso chefao");
    soltar();

    // O texto que já estava escrito é procurado assim que o catálogo fica pronto.
    await expect(sugestoes(page).first()).toContainText("O Poderoso Chefão");
    await expect(sugestoes(page).first()).toContainText("1972, The Godfather");
    await expect(oferta(page)).toHaveCount(0);
    await titulo(page).press("ArrowDown");
    await titulo(page).press("Enter");
    await page.keyboard.type("10");
    await page.keyboard.press("Enter");
    await expect(janela(page)).toBeHidden();
    await expect(capas(page)).toHaveAccessibleName("O Poderoso Chefão, nota 10,0");
    expect(
      noBanco("select titulo, ano, fonte, codigo from itens join vinculos on item_id = id"),
    ).toEqual([
      { titulo: "O Poderoso Chefão", ano: 1972, fonte: "imdb", codigo: "filme/tt0068646" },
    ]);

    // A mesma obra não entra duas vezes.
    await page.getByRole("button", { name: "Adicionar", exact: true }).click();
    await titulo(page).fill("godfather");
    await sugestoes(page).first().click();
    await expect(janela(page).getByRole("alert")).toContainText("já está na sua coleção");
  });
});

test("jogos não falam do catálogo, e o rodapé mostra a data e atualiza", async ({ page }) => {
  await page.goto("/jogos");
  await page.getByRole("button", { name: "Adicionar", exact: true }).click();
  await expect(titulo(page)).toBeFocused();
  await expect(oferta(page)).toHaveCount(0);
  await page.keyboard.press("Escape");

  const rodape = page.getByRole("contentinfo");
  await rodape.getByRole("button", { name: "Baixar (770 MB)" }).click();
  await expect(rodape).toContainText("Catálogo de 15/12/2026, com 11 filmes e séries.");
  await expect(rodape.getByRole("button", { name: "Atualizar (770 MB)" })).toBeVisible();
});

test("um download que falha explica e deixa tentar de novo", async ({ page }) => {
  await imdb.fechar();
  await abrir(page);
  await oferta(page).getByRole("button", { name: "Baixar catálogo" }).click();
  await expect(oferta(page)).toContainText("Confira a internet e tente de novo.");
  imdb = await abrirImdb({ porta: PORTA_DO_IMDB });
  await oferta(page).getByRole("button", { name: "Tentar de novo" }).click();
  await expect(oferta(page)).toHaveCount(0);
});

test.describe("capa", () => {
  // O endereço de mentira não tem imagem; aqui só importa o link.
  test.use({ erroEsperado: /404/ });

  test("chega sozinha e não troca um link que a pessoa pôs", async ({ page }) => {
    let entregar = () => {};
    await page.route("**/api/capa-da-obra?*", async (rota) => {
      await new Promise<void>((pronto) => (entregar = pronto));
      await rota.fulfill({ json: { capaUrl: CAPA } });
    });
    await abrir(page);
    await baixar(page);
    const link = janela(page).locator('input[name="capaUrl"]');

    await titulo(page).fill("cidade de deus");
    await sugestoes(page).first().click();
    await expect(janela(page).getByText("Procurando a capa…")).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Nota" })).toBeFocused();
    entregar();
    await expect(link).toHaveValue(CAPA);

    await titulo(page).fill("duna");
    await sugestoes(page).first().click();
    await page.getByRole("button", { name: "Trocar capa" }).click();
    await link.fill("https://capa.test/minha.jpg");
    entregar();
    await page.waitForTimeout(300);
    await expect(link).toHaveValue("https://capa.test/minha.jpg");
  });

  test("salvar antes não perde a capa", async ({ page }) => {
    let entregar = () => {};
    await page.route("**/api/capa-da-obra?*", async (rota) => {
      await new Promise<void>((pronto) => (entregar = pronto));
      await rota.fulfill({ json: { capaUrl: CAPA } });
    });
    await abrir(page);
    await baixar(page);
    await titulo(page).fill("cidade de deus");
    await sugestoes(page).first().click();
    await page.keyboard.type("9");
    await page.getByRole("button", { name: "Adicionar e continuar" }).click();
    await expect(titulo(page)).toHaveValue("");
    expect(noBanco("select capa_url from itens")).toEqual([{ capa_url: null }]);
    entregar();
    await expect
      .poll(() => noBanco("select titulo, nota, capa_url from itens"))
      .toEqual([{ titulo: "Cidade de Deus", nota: 9, capa_url: CAPA }]);
    // A capa é da obra anterior: o formulário em branco não a recebe.
    await expect(janela(page).locator('input[name="capaUrl"]')).toHaveValue("");
  });
});
