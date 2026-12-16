import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { limparCapas, obterCapa } from "@/lib/capas";

const DIA = 24 * 60 * 60 * 1000;
const URL_A = "https://site.test/a.jpg";
const URL_B = "https://site.test/b.jpg";
const jpeg = (final: string) =>
  Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.from(final)]);

const rede = vi.fn<typeof fetch>();
let raiz: string, pasta: string;

beforeEach(() => {
  raiz = fs.mkdtempSync(path.join(os.tmpdir(), "creditos-finais-"));
  pasta = path.join(raiz, "capas");
  rede.mockReset();
  rede.mockImplementation(async () => new Response(jpeg("original")));
  vi.stubGlobal("fetch", rede);
});
afterEach(() => fs.rmSync(raiz, { recursive: true, force: true }));

const guardadas = () => (fs.existsSync(pasta) ? fs.readdirSync(pasta) : []);
const semInternet = () => rede.mockRejectedValue(new TypeError("sem internet"));

test("baixa uma vez e depois serve daqui, mesmo sem internet", async () => {
  expect(await obterCapa(pasta, URL_A)).toEqual({
    imagem: jpeg("original"),
    formato: "image/jpeg",
  });
  semInternet();
  expect((await obterCapa(pasta, URL_A))?.imagem).toEqual(jpeg("original"));
  expect(rede).toHaveBeenCalledTimes(1);
  expect(guardadas()).toHaveLength(1);
});

test("vários pedidos juntos fazem um download só", async () => {
  await Promise.all([obterCapa(pasta, URL_A), obterCapa(pasta, URL_A), obterCapa(pasta, URL_A)]);
  expect(rede).toHaveBeenCalledTimes(1);
});

test("aos 5 meses renova sem fazer esperar; se a renovação falha, a atual continua", async () => {
  await obterCapa(pasta, URL_A);
  const cincoMeses = Date.now() + 151 * DIA;

  semInternet();
  expect((await obterCapa(pasta, URL_A, cincoMeses))?.imagem).toEqual(jpeg("original"));
  await vi.waitFor(() => expect(rede).toHaveBeenCalledTimes(2));
  expect((await obterCapa(pasta, URL_A, cincoMeses))?.imagem).toEqual(jpeg("original"));

  rede.mockImplementation(async () => new Response(jpeg("nova")));
  await vi.waitFor(async () =>
    expect((await obterCapa(pasta, URL_A, cincoMeses))?.imagem).toEqual(jpeg("nova")),
  );
  expect(guardadas()).toHaveLength(1);
});

test("antes dos 5 meses não incomoda o site", async () => {
  await obterCapa(pasta, URL_A);
  await obterCapa(pasta, URL_A, Date.now() + 149 * DIA);
  expect(rede).toHaveBeenCalledTimes(1);
});

test("aos 6 meses, sem conseguir renovar, a imagem é apagada", async () => {
  await obterCapa(pasta, URL_A);
  semInternet();
  expect(await obterCapa(pasta, URL_A, Date.now() + 181 * DIA)).toBeNull();
  expect(guardadas()).toEqual([]);
});

test.each([
  ["página no lugar da imagem", () => new Response("<html>bloqueado</html>")],
  ["SVG, que pode conter código", () => new Response("<svg xmlns='http://www.w3.org/2000/svg'/>")],
  ["capa que não existe", () => new Response(jpeg("x"), { status: 404 })],
  ["mais de 5 MB", () => new Response(Buffer.concat([jpeg("x"), Buffer.alloc(5 * 1024 * 1024)]))],
])("não guarda: %s", async (_caso, resposta) => {
  rede.mockImplementation(async () => resposta());
  expect(await obterCapa(pasta, URL_A)).toBeNull();
  expect(guardadas()).toEqual([]);
});

test("um arquivo estragado no disco é baixado de novo", async () => {
  await obterCapa(pasta, URL_A);
  fs.writeFileSync(path.join(pasta, guardadas()[0]), "lixo");
  expect((await obterCapa(pasta, URL_A))?.imagem).toEqual(jpeg("original"));
});

test("a limpeza leva as vencidas e as sem dono, e poupa as em uso e as recentes", async () => {
  await obterCapa(pasta, URL_A);
  await obterCapa(pasta, URL_B);
  fs.writeFileSync(path.join(pasta, "resto.parcial"), "x");

  await limparCapas(pasta, [URL_A]);
  expect(guardadas()).toHaveLength(3);

  await limparCapas(pasta, [URL_A], Date.now() + 2 * DIA);
  expect(guardadas()).toHaveLength(1);
  semInternet();
  expect(await obterCapa(pasta, URL_A)).not.toBeNull();

  await limparCapas(pasta, [URL_A], Date.now() + 181 * DIA);
  expect(guardadas()).toEqual([]);
});

test("limpar antes de existir qualquer capa não é erro", async () => {
  await expect(limparCapas(pasta, [])).resolves.toBeUndefined();
});
