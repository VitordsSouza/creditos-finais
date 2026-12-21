import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { salvarItem, trazerDaSteam } from "@/app/acoes";
import { GET } from "@/app/api/steam/route";
import { getDb } from "@/db";
import { buscarItens, lerColecao } from "@/db/consultas";
import type { Leitura } from "@/lib/jogos-da-steam";
import { obraNoCatalogo } from "@/lib/obra";
import { lerSteam } from "@/lib/steam";
import { abrirSteam, CHAVE, CONTA, JOGOS } from "../steam";

vi.mock("next/cache", () => ({ refresh: () => {} }));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/navigation", () => ({ redirect: () => {} }));

let steam: Awaited<ReturnType<typeof abrirSteam>> | undefined;

async function abrir(opcoes?: Parameters<typeof abrirSteam>[0]) {
  steam = await abrirSteam(opcoes);
  vi.stubEnv("STEAM_ORIGEM", steam.origem);
  return steam;
}

beforeEach(() => {
  delete (globalThis as { __banco?: unknown }).__banco;
  vi.stubEnv("STEAM_KEY", CHAVE);
  vi.stubEnv("STEAM_PERFIL", CONTA);
});
afterEach(async () => {
  await steam?.fechar();
  steam = undefined;
});

const ler = () => lerSteam(new AbortController().signal, () => {});

/** O que a página recebe, linha por linha. */
async function pagina() {
  const linhas = (await (await GET()).text()).trim().split("\n");
  return linhas.map((l) => JSON.parse(l) as { pronto?: Leitura; erro?: string; feitos?: number });
}
async function leitura() {
  const { pronto } = (await pagina()).at(-1)!;
  return pronto!;
}
const titulos = (jogos: { titulo: string }[]) => jogos.map((j) => j.titulo);

function guardar(campos: Record<string, string>) {
  const dados = new FormData();
  for (const [campo, valor] of Object.entries({ tipo: "jogo", ...campos })) dados.set(campo, valor);
  return salvarItem(null, dados);
}

test("lê os jogos jogados, com conquistas, ano e capa", async () => {
  await abrir();
  const jogos = await ler();
  expect(jogos).toHaveLength(6);
  expect(jogos.find((j) => j.codigo === "20")).toEqual({
    codigo: "20",
    titulo: "Hades",
    ano: 2020,
    capaUrl: "https://shared.steamstatic.com/store_item_assets/steam/apps/20/abc/capa_2x.jpg?t=1",
    minutos: 5760,
    conquistas: { feitas: 49, total: 49 },
    semResposta: false,
    platinado: true,
  });
  expect(jogos.find((j) => j.codigo === "40")).toMatchObject({
    conquistas: null,
    semResposta: false,
    platinado: false,
  });
  // A loja não conhece este: fica sem ano e com a capa no endereço de sempre.
  expect(jogos.find((j) => j.codigo === "80")).toMatchObject({
    ano: null,
    capaUrl:
      "https://shared.steamstatic.com/store_item_assets/steam/apps/80/library_600x900_2x.jpg",
  });
});

test.each([
  ["https://steamcommunity.com/id/fulano/", true],
  ["https://steamcommunity.com/id/fulano/games?tab=all", true],
  ["fulano", true],
  [`https://steamcommunity.com/profiles/${CONTA}/`, false],
  [CONTA, false],
])("aceita o perfil escrito como %s", async (perfil, traduz) => {
  const { pedidos } = await abrir();
  vi.stubEnv("STEAM_PERFIL", perfil);
  await ler();
  expect(pedidos[0].pathname.includes("ResolveVanityURL")).toBe(traduz);
  const lista = pedidos.find((p) => p.pathname.includes("GetOwnedGames"))!;
  expect(lista.searchParams.get("steamid")).toBe(CONTA);
});

test("cada problema da conta tem o seu aviso", async () => {
  await abrir();
  vi.stubEnv("STEAM_PERFIL", "ninguem");
  await expect(ler()).rejects.toThrow("não achou este perfil");
  vi.stubEnv("STEAM_PERFIL", CONTA);
  vi.stubEnv("STEAM_KEY", "errada");
  await expect(ler()).rejects.toThrow("recusou a chave");
  vi.stubEnv("STEAM_KEY", "");
  await expect(ler()).rejects.toThrow("Falta o STEAM_KEY");
});

test("perfil fechado: na lista de jogos ou só nas conquistas", async () => {
  await abrir({ fechado: true });
  await expect(ler()).rejects.toThrow("Detalhes dos jogos");
  await steam!.fechar();

  await abrir({
    interferir: (url, resposta) => {
      if (!url.pathname.includes("GetPlayerAchievements")) return false;
      resposta.writeHead(403);
      resposta.end(
        JSON.stringify({ playerstats: { error: "Profile is not public", success: false } }),
      );
      return true;
    },
  });
  await expect(ler()).rejects.toThrow("Detalhes dos jogos");
});

test("Steam fora do ar", async () => {
  await abrir();
  await steam!.fechar();
  await expect(ler()).rejects.toThrow("não respondeu");

  await abrir({
    interferir: (_, resposta) => {
      resposta.writeHead(503);
      resposta.end();
      return true;
    },
  });
  await expect(ler()).rejects.toThrow("com problemas");
});

test("sem a loja, os jogos entram sem ano", async () => {
  await abrir({
    interferir: (url, resposta) => {
      if (!url.pathname.includes("GetItems")) return false;
      resposta.writeHead(500);
      resposta.end();
      return true;
    },
  });
  const jogos = await ler();
  expect(jogos.every((j) => j.ano === null)).toBe(true);
  expect(jogos.find((j) => j.codigo === "10")!.platinado).toBe(true);
});

test("um jogo que falha uma vez é perguntado de novo; se falha sempre, os outros aparecem", async () => {
  const falhas = new Map([
    ["10", 1],
    ["20", 9],
  ]);
  await abrir({
    interferir: (url, resposta) => {
      const codigo = url.searchParams.get("appid") ?? "";
      const faltam = falhas.get(codigo) ?? 0;
      if (!faltam) return false;
      falhas.set(codigo, faltam - 1);
      resposta.writeHead(500);
      resposta.end();
      return true;
    },
  });
  const jogos = await ler();
  expect(jogos.find((j) => j.codigo === "10")).toMatchObject({ platinado: true });
  expect(jogos.find((j) => j.codigo === "20")).toMatchObject({
    platinado: false,
    semResposta: true,
  });
});

test("a página recebe o andamento e, no fim, os jogos separados", async () => {
  await abrir();
  const linhas = await pagina();
  expect(linhas[0]).toEqual({ feitos: 0, total: 6 });
  expect(linhas.at(-2)).toEqual({ feitos: 6, total: 6 });
  const { platinados, outros, naColecao } = linhas.at(-1)!.pronto!;
  expect(titulos(platinados)).toEqual(["Hades", "Celeste"]);
  expect(platinados.every((j) => j.marcado)).toBe(true);
  expect(titulos(outros)).toEqual([
    "Stardew Valley",
    "God of War",
    "Fora da loja",
    "Jogo sem conquistas",
  ]);
  expect(outros.some((j) => j.marcado)).toBe(false);
  expect(naColecao).toBe(0);
});

test("um erro chega à página como texto, e a chave não vai junto", async () => {
  await abrir();
  vi.stubEnv("STEAM_KEY", "segredo");
  const texto = await (await GET()).text();
  expect(JSON.parse(texto).erro).toContain("recusou a chave");
  expect(texto).not.toContain("segredo");
});

test("trazer guarda os jogos, e repetir não cria repetidos", async () => {
  await abrir();
  const { platinados, outros } = await leitura();
  const escolhidos = [...platinados, outros[0]];
  expect(await trazerDaSteam(escolhidos)).toEqual({ novos: 3, platinas: 0 });

  const itens = await buscarItens();
  // Na mesma ordem da página, com os recentes no alto.
  expect(titulos(itens)).toEqual(["Hades", "Celeste", "Stardew Valley"]);
  expect(itens[0]).toMatchObject({
    tipo: "jogo",
    ano: 2020,
    nota: null,
    concluidoEm: null,
    completou100: true,
    exemplo: false,
    vinculos: [{ fonte: "steam", codigo: "20" }],
  });
  expect(itens[2].completou100).toBe(false);

  expect(await trazerDaSteam(escolhidos)).toEqual({ novos: 0, platinas: 0 });
  const depois = await leitura();
  expect(titulos(depois.platinados)).toEqual([]);
  expect(titulos(depois.outros)).not.toContain("Stardew Valley");
  expect(depois.naColecao).toBe(3);
});

test("um jogo cadastrado à mão só ganha a platina", async () => {
  await abrir();
  const meu = { nota: "9,2", comentario: "Meu", capaUrl: "https://exemplo.com/a.jpg" };
  await guardar({ titulo: "CELESTE!", concluidoEm: "2024-03-01", ...meu });
  const [antes] = await buscarItens();

  const { platinados } = await leitura();
  const celeste = platinados.find((j) => j.titulo === "Celeste")!;
  expect(celeste).toMatchObject({
    marcado: true,
    recado: "Já está na coleção. Ganha a platina.",
  });
  expect(await trazerDaSteam([celeste])).toEqual({ novos: 0, platinas: 1 });
  expect(await buscarItens()).toEqual([
    {
      ...antes,
      completou100: true,
      alteradoEm: expect.any(Date),
      vinculos: [{ fonte: "steam", codigo: "10" }],
    },
  ]);
});

test("a platina marcada à mão nunca é tirada", async () => {
  await abrir();
  await guardar({ titulo: "Stardew Valley", ano: "2016", completou100: "on" });
  const { outros, naColecao } = await leitura();
  expect(titulos(outros)).not.toContain("Stardew Valley");
  expect(naColecao).toBe(1);
  const stardew = (await ler()).find((j) => j.codigo === "30")!;
  expect(await trazerDaSteam([stardew])).toEqual({ novos: 0, platinas: 0 });
  expect((await buscarItens())[0].completou100).toBe(true);
});

test("mesmo nome e outro ano: a página avisa e deixa desmarcado", async () => {
  await abrir({
    jogos: JOGOS.map((j) => (j.codigo === 10 ? { ...j, ano: 2021 } : j)),
  });
  await guardar({ titulo: "God of War", ano: "2018" });
  await guardar({ titulo: "Celeste", ano: "2018" });
  const { platinados, outros } = await leitura();
  const guerra = outros.find((j) => j.titulo === "God of War")!;
  expect(guerra.recado).toBe("Há um de 2018 na coleção.");
  const celeste = platinados.find((j) => j.titulo === "Celeste")!;
  expect(celeste).toMatchObject({
    marcado: false,
    recado: "Já está na coleção, de 2018. Ganha a platina.",
  });
  expect(await trazerDaSteam([guerra, celeste])).toEqual({ novos: 1, platinas: 1 });
  expect(lerColecao(getDb()).map((i) => [i.titulo, i.ano, i.completou100])).toEqual([
    ["God of War", 2022, false],
    ["Celeste", 2018, true],
    ["God of War", 2018, false],
  ]);
});

test("recusa jogos com dados estranhos, sem guardar nenhum", async () => {
  const bom = { codigo: "1", titulo: "Bom", ano: 2020, capaUrl: "https://a/b", platinado: false };
  for (const ruim of [
    { ...bom, codigo: "x" },
    { ...bom, titulo: " " },
    { ...bom, ano: 1.5 },
    { ...bom, capaUrl: "file:///c:/a" },
  ]) {
    expect(await trazerDaSteam([bom, ruim])).toHaveProperty("erro");
  }
  expect(await buscarItens()).toEqual([]);
});

test("a ficha de um jogo da Steam leva para a loja", () => {
  expect(obraNoCatalogo([{ fonte: "steam", codigo: "20" }]).link).toEqual({
    nome: "Steam",
    url: "https://store.steampowered.com/app/20/",
  });
});
