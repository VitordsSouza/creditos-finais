import type { Page } from "@playwright/test";
import { expect, guardar, noBanco, test } from "./base";

const destaque = (page: Page) => page.getByRole("region", { name: "Destaque" });
const aSeguir = (page: Page) => page.getByRole("region", { name: "A seguir" });
const faixaDeNota = (page: Page) => page.getByRole("region", { name: /^Que nota/ });
const busca = (page: Page) => page.getByRole("searchbox", { name: "Buscar na coleção" });
const achados = (page: Page) =>
  page.getByRole("list", { name: "Encontrados na coleção" }).getByRole("link");

test("vazia, convida a começar, e os exemplos enchem a tela inteira", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Guarde o primeiro filme, série ou jogo" }),
  ).toBeVisible();
  await expect(destaque(page)).toHaveCount(0);
  await page.getByRole("button", { name: "Ver com exemplos" }).click();
  await expect(destaque(page).getByRole("heading", { name: "Breaking Bad" })).toBeVisible();
  await expect(faixaDeNota(page)).toContainText("Elden Ring");
  await expect(page.getByRole("button", { name: "Tudo 12" })).toBeVisible();
});

test("o ícone responde também no endereço que o navegador pede sozinho", async ({ request }) => {
  const icone = await request.get("/favicon.ico");
  expect(icone.status()).toBe(200);
  expect(icone.headers()["content-type"]).toContain("image/svg+xml");
});

test("o destaque passa pelas maiores notas e dá a volta", async ({ page }) => {
  guardar({ titulo: "Hades", nota: 9 });
  guardar({ tipo: "filme", titulo: "Duna", nota: 8.5 });
  guardar({ tipo: "serie", titulo: "Dark", nota: 9.5 });
  guardar({ titulo: "Sem nota nenhuma" });
  await page.goto("/");
  const titulo = destaque(page).getByRole("heading");
  await expect(titulo).toHaveText("Dark");
  await expect(aSeguir(page).getByRole("listitem")).toHaveCount(2);

  await page.getByRole("button", { name: "Próximo destaque" }).click();
  await expect(titulo).toHaveText("Hades");
  await page.getByRole("button", { name: "Destaque anterior" }).click();
  await page.getByRole("button", { name: "Destaque anterior" }).click();
  await expect(titulo).toHaveText("Duna");
  await aSeguir(page).getByRole("button", { name: "Hades" }).click();
  await expect(titulo).toHaveText("Hades");

  await destaque(page).getByRole("link", { name: "Ver ficha" }).click();
  await expect(page).toHaveURL("/item/1");
  await expect(page.getByRole("heading", { level: 1, name: "Hades" })).toBeVisible();
});

test("dá a nota na faixa, corrige e passa para o próximo", async ({ page }) => {
  guardar({ titulo: "Elden Ring" });
  guardar({ tipo: "filme", titulo: "Duna" });
  await page.goto("/");
  const notas = () => noBanco("select titulo, nota from itens order by id");
  await expect(faixaDeNota(page)).toContainText("2 títulos da coleção ainda estão sem nota");

  await page.getByRole("button", { name: "Nota 7", exact: true }).click();
  await expect(faixaDeNota(page).getByRole("status")).toContainText("Nota 7,0 guardada");
  await expect.poll(notas).toContainEqual({ titulo: "Duna", nota: 7 });
  await page.getByRole("button", { name: "Nota 8", exact: true }).click();
  await expect.poll(notas).toContainEqual({ titulo: "Duna", nota: 8 });
  await expect(page.getByRole("button", { name: "Nota 8", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  await page.getByRole("button", { name: "Dar nota ao próximo" }).click();
  await expect(faixaDeNota(page)).toContainText("Elden Ring");
  await page.getByRole("button", { name: "Nota 10", exact: true }).click();
  await expect.poll(notas).toEqual([
    { titulo: "Elden Ring", nota: 10 },
    { titulo: "Duna", nota: 8 },
  ]);
  await page.reload();
  await expect(destaque(page)).toBeVisible();
  await expect(faixaDeNota(page)).toHaveCount(0);
});

test.describe("com o servidor fora do ar", () => {
  test.use({ erroEsperado: /ERR_FAILED|Failed to fetch/ });

  test("a nota que não foi salva é avisada e desfeita", async ({ page }) => {
    guardar({ titulo: "Elden Ring" });
    await page.goto("/");
    await page.route("**/*", (rota) =>
      rota.request().method() === "POST" ? rota.abort() : rota.fallback(),
    );
    const nove = page.getByRole("button", { name: "Nota 9", exact: true });
    await nove.click();
    await expect(faixaDeNota(page).getByRole("alert")).toContainText("A nota não foi salva");
    await expect(nove).toHaveAttribute("aria-pressed", "false");
  });
});

test("a busca ignora acento e leva à ficha pelo teclado", async ({ page }) => {
  guardar({ tipo: "filme", titulo: "Ágora", nota: 8 });
  guardar({ tipo: "filme", titulo: "Agora Vai" });
  guardar({ titulo: "Hades", nota: 9 });
  await page.goto("/jogos");
  await busca(page).fill("agora");
  await expect(achados(page)).toHaveCount(2);
  await expect(achados(page).first()).toContainText("Filme, sem nota");
  await busca(page).press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(achados(page).nth(1)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/item/1");
  await expect(page.getByRole("heading", { level: 1, name: "Ágora" })).toBeVisible();
  await expect(busca(page)).toHaveValue("");

  await busca(page).fill("nada disso");
  await expect(page.getByText("Ainda não está na sua coleção.")).toBeVisible();
  await busca(page).press("Escape");
  await expect(busca(page)).toHaveValue("");
});

test("o que a busca não acha pode ser adicionado, já escrito e procurado", async ({ page }) => {
  await page.route("**/api/buscar?*", (rota) => {
    const pedido = new URL(rota.request().url()).searchParams;
    return rota.fulfill({
      json: {
        resultados: [
          {
            vinculo: { fonte: "imdb", codigo: "filme/tt0133093" },
            titulo: `${pedido.get("q")} (${pedido.get("tipo")})`,
            original: null,
            ano: 1999,
            capaUrl: null,
            miniatura: null,
          },
        ],
      },
    });
  });
  guardar({ titulo: "Hades" });
  await page.goto("/filmes-e-series");
  const adicionar = page.getByRole("button", { name: /^Adicionar “/ });
  await busca(page).fill("had");
  await expect(achados(page)).toHaveCount(1);
  await expect(adicionar).toHaveCount(0);

  await busca(page).fill(" matrix ");
  await busca(page).press("ArrowDown");
  await expect(adicionar).toBeFocused();
  await expect(adicionar).toHaveText("Adicionar “matrix”");
  await page.keyboard.press("Enter");
  const janela = page.getByRole("dialog", { name: "Adicionar item" });
  const titulo = janela.getByRole("combobox", { name: "Título" });
  await expect(titulo).toBeFocused();
  await expect(titulo).toHaveValue("matrix");
  await expect(janela.getByRole("option")).toContainText("matrix (filme)");
  await expect(janela.getByRole("radio")).toHaveCount(3);

  // Fechar sem mexer em nada não pergunta, e o foco volta para a busca, já limpa.
  await janela.getByRole("button", { name: "Fechar" }).click();
  await expect(janela).toBeHidden();
  await expect(busca(page)).toBeFocused();
  await expect(busca(page)).toHaveValue("");

  // O botão do topo continua abrindo em branco, só com os tipos da página.
  await page.getByRole("button", { name: "Adicionar", exact: true }).click();
  await expect(page.getByRole("combobox", { name: "Título" })).toHaveValue("");
  await expect(page.getByRole("dialog").getByRole("radio")).toHaveCount(2);
});

test("no início, Adicionar oferece os três tipos", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Adicionar", exact: true }).click();
  const janela = page.getByRole("dialog", { name: "Adicionar item" });
  await expect(janela.getByRole("radio")).toHaveCount(3);
});

test("a fileira filtra, e as setas só aparecem quando há mais para ver", async ({ page }) => {
  for (let i = 1; i <= 9; i++) guardar({ titulo: `Jogo ${i}`, nota: i, cem: i > 7 });
  await page.goto("/");
  const colecao = page.getByRole("region", { name: "Sua coleção" });
  const depois = colecao.getByRole("button", { name: "Sua coleção: próximos" });
  const antes = colecao.getByRole("button", { name: "Sua coleção: anteriores" });
  await expect(antes).toHaveCount(0);
  await depois.click();
  await expect(antes).toBeVisible();

  await colecao.getByRole("button", { name: "Platinados 2" }).click();
  await expect(colecao.getByRole("listitem")).toHaveCount(2);
  await expect(depois).toHaveCount(0);
  await expect(antes).toHaveCount(0);
});
