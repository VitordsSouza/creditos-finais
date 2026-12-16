import type { Locator, Page } from "@playwright/test";
import { capas, expect, guardar, noBanco, test } from "./base";

/** Contraste entre duas cores do sistema, medido como a tela realmente as pinta. */
const contraste = (page: Page, a: string, b: string) =>
  page.evaluate(
    ([a, b]) => {
      const tela = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
      const amostra = document.body.appendChild(document.createElement("i"));
      const brilho = (cor: string) => {
        amostra.style.color = `var(--${cor})`;
        tela.fillStyle = getComputedStyle(amostra).color;
        tela.fillRect(0, 0, 1, 1);
        const [r, g, b] = [...tela.getImageData(0, 0, 1, 1).data].slice(0, 3).map((c) => {
          const v = c / 255;
          return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const [claro, escuro] = [brilho(a), brilho(b)].sort((x, y) => y - x);
      amostra.remove();
      return (claro + 0.05) / (escuro + 0.05);
    },
    [a, b],
  );

const estilo = (alvo: Locator, propriedade: string) =>
  alvo.evaluate((e, p) => getComputedStyle(e).getPropertyValue(p), propriedade);

for (const modo of ["claro", "escuro"]) {
  test(`no modo ${modo}, textos e divisórias têm contraste`, async ({ page }) => {
    await page.addInitScript((m) => localStorage.setItem("modo", m), modo);
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-modo", modo);
    for (const [texto, fundo] of [
      ["texto", "fundo"],
      ["suave", "fundo"],
      ["suave", "superficie"],
      ["suave", "elevada"],
      ["realce", "fundo"],
      ["realce", "elevada"],
      ["texto", "linha"],
      ["sobre-secundaria", "secundaria"],
      ["sobre-secundaria", "secundaria-sobre"],
      ["sobre-secundaria", "secundaria-apertada"],
      ["sobre-destaque", "destaque"],
    ]) {
      const valor = await contraste(page, texto, fundo);
      expect(valor, `${texto} sobre ${fundo}`).toBeGreaterThanOrEqual(4.5);
    }
    // A estrela é um desenho ao lado do número, e desenhos pedem 3.
    expect(await contraste(page, "estrela", "superficie"), "estrela").toBeGreaterThanOrEqual(3);
    expect(await contraste(page, "linha", "fundo"), "divisórias").toBeGreaterThan(1.6);
    expect(await contraste(page, "superficie", "fundo"), "cartões").toBeGreaterThan(1.1);
  });
}

test("o botão principal responde ao mouse e mostra o foco do teclado", async ({ page }) => {
  await page.goto("/");
  const botao = page.getByRole("button", { name: "Adicionar", exact: true });
  const normal = await estilo(botao, "background-color");
  await botao.hover();
  await expect.poll(() => estilo(botao, "background-color")).not.toBe(normal);

  await page.getByRole("button", { name: "Modo claro" }).focus();
  await page.keyboard.press("Tab");
  await expect(botao).toBeFocused();
  // Claro sobre o fundo preto, já no primeiro instante.
  expect(await estilo(botao, "outline")).toBe("2px solid rgb(233, 233, 233)");
});

test("cada erro aparece no seu campo, que recebe o foco, e some ao corrigir", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Adicionar", exact: true }).click();
  const janela = page.getByRole("dialog");
  const adicionar = janela.getByRole("button", { name: "Adicionar", exact: true });
  const erro = janela.getByRole("alert");

  const titulo = janela.getByRole("combobox", { name: "Título" });
  await adicionar.click();
  await expect(erro).toHaveText("Escreva o título.");
  await expect(titulo).toBeFocused();
  await expect(titulo).toHaveAccessibleDescription("Escreva o título.");
  await titulo.fill("X");
  await expect(erro).toHaveCount(0);

  const nota = janela.getByRole("spinbutton", { name: "Nota" });
  await nota.fill("12");
  await adicionar.click();
  await expect(erro).toHaveText("A nota vai de 0 a 10, com uma casa depois da vírgula.");
  await expect(nota).toBeFocused();
  await janela.getByRole("slider").fill("9");
  await expect(erro).toHaveCount(0);

  const ano = janela.getByLabel("Ano");
  await ano.fill("98");
  await adicionar.click();
  await expect(erro).toHaveText("O ano precisa ter 4 dígitos.");
  await expect(ano).toBeFocused();
  expect(noBanco("select id from itens")).toEqual([]);

  await ano.fill("1998");
  await adicionar.click();
  await expect(janela).toBeHidden();
  expect(noBanco("select titulo, ano, nota from itens")).toEqual([
    { titulo: "X", ano: 1998, nota: 9 },
  ]);
});

test("uma lista sem nome pede o nome, e o campo recebe o foco", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Nova tier list" }).click();
  await page.getByRole("button", { name: "Criar tier list" }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toHaveText("Dê um nome para a lista.");
  await expect(page.getByLabel("Nome")).toBeFocused();
});

test("a capa escolhida ganha a moldura forte, e só ela", async ({ page }) => {
  guardar({ titulo: "Celeste" });
  guardar({ titulo: "Hades" });
  await page.goto("/jogos");
  const moldura = (titulo: string) =>
    estilo(capas(page).filter({ hasText: titulo }).locator("> span").first(), "box-shadow");
  // Sem escolha, a marcada é a que está na ficha: a primeira da grade.
  expect(await moldura("Hades")).toContain("4px");
  await capas(page).filter({ hasText: "Celeste" }).click();
  expect(await moldura("Celeste")).toContain("4px");
  expect(await moldura("Hades")).toBe("none");
});

test.describe("página interna do sistema", () => {
  test.use({ erroEsperado: /status of 404/ });

  test("não existe na versão que a pessoa usa", async ({ page }) => {
    expect((await page.goto("/sistema"))?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "Esta página não existe" })).toBeVisible();
  });
});
