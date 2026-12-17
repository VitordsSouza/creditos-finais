import { expect, guardar, noBanco, test } from "./base";

test.describe("quando algo falha", () => {
  // Com o banco quebrado, o servidor avisa o navegador sem revelar o motivo.
  test.use({
    erroEsperado: /Server Components render|Minified React error|ERR_FAILED|Failed to fetch/,
  });

  test("banco com problema mostra a tela de erro, e tentar de novo recupera", async ({ page }) => {
    guardar({ titulo: "Celeste", nota: 9 });
    noBanco("alter table itens rename to itens_fora");
    try {
      await page.goto("/jogos");
      await expect(page.getByRole("heading", { name: "Esta página não abriu" })).toBeVisible();
    } finally {
      noBanco("alter table itens_fora rename to itens");
    }
    await page.getByRole("button", { name: "Tentar de novo" }).click();
    await expect(page.getByText("1 jogo", { exact: true })).toBeVisible();
  });

  test("app fechado no meio de uma ação leva à tela de erro", async ({ page }) => {
    await page.goto("/");
    await page.route("**/*", (rota) =>
      rota.request().method() === "POST" ? rota.abort() : rota.fallback(),
    );
    await page.getByRole("button", { name: "Ver com exemplos" }).click();
    await expect(page.getByRole("heading", { name: "Esta página não abriu" })).toBeVisible();
    await page.getByRole("button", { name: "Tentar de novo" }).click();
    await expect(
      page.getByRole("heading", {
        name: "Guarde o primeiro filme, série ou jogo que você terminou",
      }),
    ).toBeVisible();
  });
});

test.describe("endereço que não existe", () => {
  test.use({ erroEsperado: /status of 404/ });

  test("explica e leva de volta", async ({ page }) => {
    for (const endereco of ["/tier-lists/999", "/tier-lists/abc", "/nada"]) {
      await page.goto(endereco);
      await expect(page.getByRole("heading", { name: "Esta página não existe" })).toBeVisible();
    }
    await page.getByRole("link", { name: "Ir para o início" }).click();
    await expect(page.getByRole("heading", { name: "Suas tier lists" })).toBeVisible();
  });
});
