import type { Page } from "@playwright/test";
import { abrirSteam } from "../steam";
import { PORTA_DA_STEAM } from "./ambiente";
import { capas, expect, guardar, noBanco, test } from "./base";

let steam: Awaited<ReturnType<typeof abrirSteam>> | undefined;

const abrirConta = async (opcoes?: Parameters<typeof abrirSteam>[0]) => {
  steam = await abrirSteam({ porta: PORTA_DA_STEAM, ...opcoes });
};
const jogo = (page: Page, nome: string) => page.getByRole("checkbox", { name: nome, exact: true });
const grupo = (page: Page, nome: RegExp) => page.getByRole("region", { name: nome });

test.beforeEach(async ({ page }) => {
  const pixel = Buffer.from("R0lGODlhAQABAAAAACwAAAAAAQABAAA=", "base64");
  // As capas de mentira não existem na Steam: nem direto de lá, nem pela cópia que o app guarda.
  for (const endereco of ["**/shared.steamstatic.com/**", "**/api/capas/**"]) {
    await page.route(endereco, (rota) => rota.fulfill({ contentType: "image/gif", body: pixel }));
  }
});
test.afterEach(async () => {
  await steam?.fechar();
  steam = undefined;
});

test("traz os platinados e um escolhido, e na segunda vez não repete", async ({ page }) => {
  await abrirConta();
  await page.goto("/jogos");
  // Sem nenhum jogo ainda, o caminho está no primeiro uso.
  await page.getByRole("link", { name: "Trazer da Steam" }).click();
  await expect(page).toHaveTitle("Trazer da Steam | Créditos Finais");
  await expect(page.getByText("6 jogos na conta")).toBeVisible();
  await expect(jogo(page, "Hades")).toBeChecked();
  await expect(jogo(page, "Celeste")).toBeChecked();
  await expect(grupo(page, /^Outros/).getByRole("checkbox", { checked: true })).toHaveCount(0);
  await expect(jogo(page, "Hades")).toHaveAccessibleDescription(/2020, 96 horas Todas/);

  await page.getByLabel("Procurar nestes jogos").fill("stardew");
  await expect(grupo(page, /^Outros/).getByRole("checkbox")).toHaveCount(1);
  await jogo(page, "Stardew Valley").focus();
  await page.keyboard.press("Space");
  await page.getByLabel("Procurar nestes jogos").fill("nada disso");
  await expect(page.getByText("Nenhum jogo com “nada disso”.")).toBeVisible();
  // O escolhido continua valendo, mesmo fora da busca.
  await page.getByRole("button", { name: "Trazer 3 jogos" }).click();
  await expect(page.getByRole("heading", { name: "3 jogos entraram na coleção." })).toBeFocused();

  await page.getByRole("link", { name: "Ver os que estão sem nota" }).click();
  await expect(capas(page)).toHaveCount(3);
  await page.goto("/jogos");
  await expect(page.getByText("3 jogos, 2 platinados")).toBeVisible();

  await grupo(page, /^Platinados/)
    .getByRole("link", { name: "Trazer da Steam" })
    .click();
  await expect(page.getByText("3 já estão na coleção.")).toBeVisible();
  await expect(jogo(page, "Hades")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Trazer/ })).toBeDisabled();
});

test("o que já está na coleção ganha só a platina", async ({ page }) => {
  await abrirConta();
  guardar({ titulo: "Celeste", ano: 2018, nota: 9.2 });
  await page.goto("/jogos/steam");
  await expect(page.getByText("Já está na coleção. Ganha a platina.")).toBeVisible();
  await jogo(page, "Hades").uncheck();
  await page.getByRole("button", { name: "Trazer 1 jogo", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "1 que já estava lá ganhou a platina." }),
  ).toBeVisible();
  expect(noBanco("select titulo, nota, completou_100 from itens")).toEqual([
    { titulo: "Celeste", nota: 9.2, completou_100: 1 },
  ]);
  await page.getByRole("link", { name: "Ver todos os jogos" }).click();
  await capas(page).first().click();
  await expect(page.getByRole("link", { name: /^Ver na Steam/ })).toBeVisible();
});

test("mostra o andamento, e o erro deixa tentar de novo", async ({ page }) => {
  await page.goto("/jogos/steam");
  // Com a Steam fechada.
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(/A Steam não respondeu/);

  let soltar = () => {};
  const segurar = new Promise<void>((pronto) => (soltar = pronto));
  let segurados = 0;
  await abrirConta({
    interferir: (url, resposta) => {
      if (url.searchParams.get("appid") !== "80" || segurados++) return false;
      void segurar.then(() => resposta.writeHead(400).end('{"playerstats":{"error":"no stats"}}'));
      return true;
    },
  });
  await page.getByRole("button", { name: "Tentar de novo" }).click();
  await expect(page.getByText("5 de 6 jogos")).toBeVisible();
  await expect(page.getByRole("progressbar", { name: "Leitura da Steam" })).toBeVisible();
  soltar();
  await expect(jogo(page, "Fora da loja")).toBeVisible();
});

test("conta sem nada novo", async ({ page }) => {
  await abrirConta({ jogos: [] });
  await page.goto("/jogos/steam");
  await expect(page.getByRole("heading", { name: "Nada novo para trazer" })).toBeVisible();
});

for (const largura of [375, 700, 1024]) {
  test(`cabe em uma janela de ${largura}`, async ({ page }) => {
    await abrirConta();
    guardar({ titulo: "God of War", ano: 2018 });
    await page.setViewportSize({ width: largura, height: 800 });
    await page.goto("/jogos/steam");
    await expect(page.getByText("Há um de 2018 na coleção.")).toBeVisible();
    const sobra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(sobra).toBe(0);
    // O último, ao receber o foco pelo teclado, não fica atrás da barra de baixo.
    const ultimo = page.getByRole("checkbox").last();
    await ultimo.focus();
    const barra = page.getByRole("button", { name: /^Trazer/ });
    const [marca, botao] = [(await ultimo.boundingBox())!, (await barra.boundingBox())!];
    expect(marca.y + marca.height).toBeLessThan(botao.y);
  });
}
