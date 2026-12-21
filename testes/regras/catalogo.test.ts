import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { buscarNoCatalogo, detalhesNoCatalogo, situacaoDoCatalogo } from "@/lib/catalogo";
import { palavras } from "@/lib/titulo";
import { montar } from "../../scripts/catalogo";
import { abrirImdb, ARQUIVOS } from "../imdb";

let pasta: string;
let destino: string;
let imdb: Awaited<ReturnType<typeof abrirImdb>> | undefined;

beforeEach(() => {
  pasta = fs.mkdtempSync(path.join(os.tmpdir(), "catalogo-"));
  destino = path.join(pasta, "catalogo.db");
  vi.stubEnv("BANCO_ARQUIVO", path.join(pasta, "ranking.db"));
  vi.stubEnv("TMDB_TOKEN", "");
});
afterEach(async () => {
  await imdb?.fechar();
  imdb = undefined;
  fs.rmSync(pasta, { recursive: true, force: true });
});

async function montarDe(opcoes?: Parameters<typeof abrirImdb>[0]) {
  imdb = await abrirImdb(opcoes);
  return montar(destino, { origem: imdb.origem });
}
const titulos = (tipo: "filme" | "serie", texto: string) =>
  buscarNoCatalogo(tipo, texto)?.map((a) => a.titulo);

test("sem catálogo não há onde buscar, e o app sabe disso", () => {
  expect(buscarNoCatalogo("filme", "duna")).toBeNull();
  expect(situacaoDoCatalogo()).toEqual({
    pronto: null,
    porcento: null,
    erro: null,
    semBusca: true,
    comTmdb: false,
  });
});

const buscarNaRota = async (q: string) => {
  const { GET } = await import("@/app/api/buscar/route");
  const pedido = { nextUrl: new URL(`http://app/api/buscar?tipo=filme&q=${q}`) };
  return (await GET(pedido as Parameters<typeof GET>[0])).json();
};

test("com a chave, o TMDB vem primeiro; se ele falha, o catálogo responde e avisa", async () => {
  await montarDe();
  vi.stubEnv("TMDB_TOKEN", "a.b.c");
  const rede = vi.fn<typeof fetch>();
  vi.stubGlobal("fetch", rede);

  rede.mockResolvedValueOnce(
    Response.json({
      results: [{ id: 438631, title: "Duna", release_date: "2021-09-15", poster_path: null }],
    }),
  );
  expect(await buscarNaRota("duna")).toEqual({
    resultados: [expect.objectContaining({ vinculo: { fonte: "tmdb", codigo: "movie/438631" } })],
  });
  expect(situacaoDoCatalogo()).toMatchObject({ comTmdb: true, semBusca: false });

  rede.mockRejectedValueOnce(new TypeError("sem internet"));
  const reserva = await buscarNaRota("duna");
  expect(reserva.aviso).toBe("O TMDB não respondeu. Resultados do catálogo deste computador.");
  expect(reserva.resultados[0].vinculo.fonte).toBe("imdb");

  rede.mockResolvedValueOnce(new Response(null, { status: 401 }));
  expect((await buscarNaRota("duna")).aviso).toBe(
    "O TMDB recusou a chave. Resultados do catálogo deste computador.",
  );
});

test("sem catálogo, a falha do TMDB aparece como erro", async () => {
  vi.stubEnv("TMDB_TOKEN", "a.b.c");
  vi.stubGlobal("fetch", vi.fn<typeof fetch>().mockRejectedValue(new TypeError("sem internet")));
  expect(await buscarNaRota("duna")).toEqual({ erro: expect.stringContaining("não respondeu") });
});

test("guarda só filmes e séries conhecidos, sem conteúdo adulto", async () => {
  const { total, quando } = await montarDe();
  expect(total).toBe(11);
  expect(situacaoDoCatalogo()).toMatchObject({ pronto: { total, quando }, semBusca: false });
  expect(new Date(quando).toISOString()).toBe("2026-12-15T12:00:00.000Z");
  expect(titulos("filme", "dune")).toEqual(["Duna", "Duna: Parte Um", "Dune Yearless"]);
  expect(fs.readdirSync(pasta)).toEqual(["catalogo.db"]);
});

test("devolve o título oficial do Brasil, o original e o código do IMDb", async () => {
  await montarDe();
  expect(buscarNoCatalogo("filme", "poderoso chef")).toEqual([
    {
      vinculo: { fonte: "imdb", codigo: "filme/tt0068646" },
      titulo: "O Poderoso Chefão",
      original: "The Godfather",
      ano: 1972,
      capaUrl: null,
      miniatura: null,
    },
    expect.objectContaining({ titulo: "O Poderoso Chefão: Parte II" }),
  ]);
  expect(buscarNoCatalogo("serie", "squid")).toMatchObject([
    { titulo: "Round 6", original: "Ojing-eo geim", vinculo: { codigo: "serie/tt10919420" } },
  ]);
  // O título do Brasil igual ao de origem não se repete embaixo.
  expect(buscarNoCatalogo("filme", "city of god")).toMatchObject([
    { titulo: "Cidade de Deus", original: null },
  ]);
});

test.each([
  ["o padrinho", "O Poderoso Chefão"],
  ["PODEROSO CHEFAO", "O Poderoso Chefão"],
  ["poderoso chefão 2", "O Poderoso Chefão: Parte II"],
  ["velozes e furiosos", "Velozes & Furiosos"],
  ["velozes & furiosos", "Velozes & Furiosos"],
  ["its a wonderful", "A Felicidade Não se Compra"],
  ["it's a wonderful", "A Felicidade Não se Compra"],
  ["duna parte 1", "Duna: Parte Um"],
  ["duna", "Duna"],
  ["duna 1984", "Duna"],
  ["duna 2021", "Duna: Parte Um"],
])("filme: %j acha %j primeiro", async (texto, titulo) => {
  await montarDe();
  expect(titulos("filme", texto)?.[0]).toBe(titulo);
});

test("o título de origem igual ao digitado vence um estrangeiro mais votado", async () => {
  await montarDe();
  expect(titulos("serie", "grande familia")).toEqual(["A Grande Família", "Grande Família"]);
  expect(titulos("filme", "grande familia")).toEqual([]);
});

test("pontuação e comandos do banco no texto não quebram a busca", async () => {
  await montarDe();
  for (const texto of ['"', "*", "duna*", 'duna" OR "x', "NEAR(duna)", "a:b", "-", "^duna", "'"]) {
    expect(Array.isArray(buscarNoCatalogo("filme", texto)), texto).toBe(true);
  }
  expect(titulos("filme", "!!!")).toEqual([]);
});

test("um título só com uma ligação continua existindo", () => {
  expect(palavras("E")).toEqual(["e"]);
  expect(palavras("Romeu e Julieta")).toEqual(["romeu", "julieta"]);
});

test("se a conexão cair no meio, continua de onde parou", async () => {
  let caiu = false;
  await montarDe({
    interferir: (pedido, resposta, corpo) => {
      if (caiu || pedido.method === "HEAD" || !pedido.url!.includes("akas")) return false;
      caiu = true;
      resposta.writeHead(200, { "Content-Length": corpo.length, ETag: '"1"' });
      resposta.write(corpo.subarray(0, 100), () => setTimeout(() => resposta.destroy(), 100));
      return true;
    },
  });
  expect(imdb!.pedidos.at(-1)).toBe("GET title.akas bytes=100-");
  expect(titulos("filme", "poderoso")).toHaveLength(2);
});

test("uma atualização que falha mantém o catálogo anterior", async () => {
  await montarDe();
  await imdb!.fechar();
  const falhas = [
    { arquivos: { "title.akas": "outra\tcoisa\n1\t2\n" }, erro: "mudou o formato" },
    {
      arquivos: { "title.basics": ARQUIVOS["title.basics"].split("\n")[0] + "\n" },
      erro: "vazios",
    },
    {
      interferir: (_: unknown, resposta: import("node:http").ServerResponse) => {
        resposta.writeHead(503).end();
        return true;
      },
      erro: "não entregou",
    },
  ];
  for (const { erro, ...opcoes } of falhas) {
    await expect(montarDe(opcoes)).rejects.toThrow(erro);
    await imdb!.fechar();
    expect(titulos("filme", "poderoso")).toHaveLength(2);
    expect(fs.readdirSync(pasta)).toEqual(["catalogo.db"]);
  }
});

test("dois downloads ao mesmo tempo não se atropelam, e restos antigos somem", async () => {
  const vivo = `${destino}.${process.ppid}.parcial`;
  fs.writeFileSync(vivo, "");
  await expect(montarDe()).rejects.toThrow("já está sendo baixado");
  expect(fs.existsSync(vivo)).toBe(true);
  fs.rmSync(vivo);
  await imdb!.fechar();

  fs.writeFileSync(`${destino}.999999999.parcial`, "");
  await montarDe();
  expect(fs.readdirSync(pasta)).toEqual(["catalogo.db"]);
});

test("um arquivo estragado conta como sem catálogo", () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  fs.writeFileSync(destino, "isto não é um banco de dados, é só um texto qualquer".repeat(20));
  expect(buscarNoCatalogo("filme", "duna")).toBeNull();
  expect(situacaoDoCatalogo().pronto).toBeNull();
});

test("guarda duração, gêneros em português e o ano em que a série terminou", async () => {
  await montarDe();
  expect(detalhesNoCatalogo("filme/tt0068646")).toEqual({
    original: "The Godfather",
    fim: null,
    duracao: 175,
    generos: ["Crime", "Drama"],
  });
  expect(detalhesNoCatalogo("serie/tt10919420")).toMatchObject({
    fim: 2025,
    generos: ["Ação", "Drama", "Suspense"],
  });
  // Um gênero sem tradução aparece como veio; obra sem dados, sem nada.
  expect(detalhesNoCatalogo("filme/tt0317248")?.generos).toEqual([
    "Crime",
    "Drama",
    "Unknown-Genre",
  ]);
  expect(detalhesNoCatalogo("filme/tt0087182")).toMatchObject({ duracao: null, generos: [] });
  expect(detalhesNoCatalogo("filme/tt0000001")).toBeNull();
  expect(detalhesNoCatalogo("movie/550")).toBeNull();
});

test("um catálogo do formato anterior conta como sem catálogo", async () => {
  await montarDe();
  const Database = (await import("better-sqlite3")).default;
  const db = new Database(destino);
  db.pragma("user_version = 1");
  db.close();
  expect(situacaoDoCatalogo().pronto).toBeNull();
  expect(detalhesNoCatalogo("filme/tt0068646")).toBeNull();
});
