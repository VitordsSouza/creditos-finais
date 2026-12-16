import fs from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { BANCO_DE_TESTE } from "./ambiente";
import { capas, expect, guardar, noBanco, test } from "./base";

// Um ponto em PNG: o menor arquivo que o navegador aceita como imagem de verdade.
const PONTO = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64",
);

let site: http.Server, pedidos: number, endereco: string;

test.beforeEach(async () => {
  fs.rmSync(path.join(path.dirname(BANCO_DE_TESTE), "capas"), { recursive: true, force: true });
  pedidos = 0;
  site = http.createServer((pedido, resposta) => {
    pedidos++;
    if (pedido.url === "/capa.png") resposta.end(PONTO);
    else resposta.writeHead(404).end();
  });
  await new Promise<void>((pronto) => site.listen(0, "127.0.0.1", pronto));
  endereco = `http://127.0.0.1:${(site.address() as AddressInfo).port}`;
});
test.afterEach(() => {
  site.closeAllConnections();
  site.close();
});

test("a capa continua aparecendo quando o site de origem sai do ar", async ({ page, context }) => {
  guardar({ titulo: "Celeste" });
  noBanco("update itens set capa_url = ?", `${endereco}/capa.png`);

  await page.goto("/jogos");
  const imagem = capas(page).getByRole("img", { name: "Celeste" });
  const largura = () => imagem.evaluate((i: HTMLImageElement) => i.naturalWidth);
  await expect.poll(largura).toBe(1);
  expect(pedidos).toBe(1);

  site.closeAllConnections();
  site.close();
  // Sem a memória do navegador, para provar que vem do disco.
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.clearBrowserCache");
  await page.reload();
  await expect.poll(largura).toBe(1);
  await expect(imagem).toHaveAttribute("src", /^\/api\/capas\/1\?v=/);
});

test.describe("sem capa disponível", () => {
  test.use({ erroEsperado: /status of 404/ });

  test("mostra a estampa com o título, já na primeira visita", async ({ page }) => {
    guardar({ titulo: "Celeste" });
    noBanco("update itens set capa_url = ?", `${endereco}/nada.png`);
    await page.goto("/jogos");
    await expect(capas(page).getByRole("img")).toHaveCount(0);
    await expect(capas(page).locator("svg")).toBeVisible();
  });
});
