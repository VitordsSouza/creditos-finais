import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { beforeEach, expect, test, vi } from "vitest";
import type { Vinculo } from "@/lib/dominio";

const rede = vi.fn<typeof fetch>();
const pedidos = () => rede.mock.calls.map(([url]) => new URL(String(url)));

// O que já foi pedido fica lembrado no módulo, então cada teste carrega um novo.
beforeEach(() => {
  vi.resetModules();
  delete (globalThis as { __obras?: unknown }).__obras;
  rede.mockReset();
  vi.stubGlobal("fetch", rede);
  vi.stubEnv("TMDB_TOKEN", "a.b.c");
  vi.stubEnv("IGDB_CLIENT_ID", "id");
  vi.stubEnv("IGDB_CLIENT_SECRET", "segredo");
});

const deFora = async (...vinculos: Vinculo[]) => (await import("@/lib/obra")).obraDeFora(vinculos);
const token = () => Response.json({ access_token: "t", expires_in: 3600 });

test("filme do catálogo: só a sinopse vem do TMDB, em português", async () => {
  rede.mockResolvedValueOnce(
    Response.json({ movie_results: [{ overview: "Um padrinho." }], tv_results: [] }),
  );
  expect(await deFora({ fonte: "imdb", codigo: "filme/tt0068646" })).toEqual({
    sinopse: "Um padrinho.",
  });
  expect(pedidos()[0].pathname).toBe("/3/find/tt0068646");
  expect(pedidos()[0].searchParams.get("language")).toBe("pt-BR");
});

test("sem a chave do TMDB, ninguém é chamado", async () => {
  vi.stubEnv("TMDB_TOKEN", "");
  expect(await deFora({ fonte: "imdb", codigo: "serie/tt0903747" })).toEqual({});
  expect(rede).not.toHaveBeenCalled();
});

test("um item antigo do TMDB traz também duração e gêneros", async () => {
  rede.mockResolvedValueOnce(
    Response.json({ overview: "", episode_run_time: [49], genres: [{ name: "Drama" }] }),
  );
  expect(await deFora({ fonte: "tmdb", codigo: "tv/1396" })).toEqual({
    duracao: 49,
    generos: ["Drama"],
  });
  expect(pedidos()[0].pathname).toBe("/3/tv/1396");
});

test("TMDB: um pedido traz título original, fim da série e o código do IMDb", async () => {
  rede.mockResolvedValueOnce(
    Response.json({
      name: "Breaking Bad: A Química do Mal",
      original_name: "Breaking Bad",
      overview: "Um professor.",
      status: "Ended",
      last_air_date: "2013-09-29",
      external_ids: { imdb_id: "tt0903747" },
    }),
  );
  const { detalharNoTmdb } = await import("@/lib/obra");
  expect(await detalharNoTmdb("tv/1396")).toEqual({
    obra: { sinopse: "Um professor.", original: "Breaking Bad", fim: 2013 },
    imdb: { fonte: "imdb", codigo: "serie/tt0903747" },
  });
  expect(pedidos()[0].searchParams.get("append_to_response")).toBe("external_ids");

  rede.mockResolvedValueOnce(
    Response.json({ title: "Duna", original_title: "Duna", external_ids: {} }),
  );
  expect(await detalharNoTmdb("movie/438631")).toEqual({ obra: {}, imdb: null });
  rede.mockRejectedValueOnce(new TypeError("sem internet"));
  expect(await detalharNoTmdb("movie/438631")).toBeNull();
});

test("os detalhes ficam guardados: a ficha abre sem internet, renova aos 5 meses e esquece aos 6", async () => {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), "detalhes-"));
  vi.stubEnv("BANCO_ARQUIVO", path.join(pasta, "ranking.db"));
  const vinculo: Vinculo = { fonte: "tmdb", codigo: "movie/238" };
  const esquecer = () => {
    vi.resetModules();
    delete (globalThis as { __obras?: unknown }).__obras;
  };
  const envelhecer = (dias: number) => {
    const [arquivo] = fs.readdirSync(path.join(pasta, "detalhes"));
    const quando = new Date(Date.now() - dias * 24 * 60 * 60 * 1000);
    fs.utimesSync(path.join(pasta, "detalhes", arquivo), quando, quando);
  };
  try {
    rede.mockResolvedValueOnce(Response.json({ overview: "Um padrinho.", runtime: 175 }));
    expect(await deFora(vinculo)).toEqual({ sinopse: "Um padrinho.", duracao: 175 });

    esquecer();
    rede.mockRejectedValue(new TypeError("sem internet"));
    expect(await deFora(vinculo)).toEqual({ sinopse: "Um padrinho.", duracao: 175 });
    expect(rede).toHaveBeenCalledTimes(1);

    envelhecer(160);
    esquecer();
    expect(await deFora(vinculo)).toEqual({ sinopse: "Um padrinho.", duracao: 175 });
    await vi.waitFor(() => expect(rede).toHaveBeenCalledTimes(2));

    envelhecer(181);
    esquecer();
    expect(await deFora(vinculo)).toEqual({});
    expect(fs.readdirSync(path.join(pasta, "detalhes"))).toEqual([]);
  } finally {
    fs.rmSync(pasta, { recursive: true, force: true });
  }
});

test("jogo: gêneros em português, plataformas e o link do IGDB", async () => {
  rede.mockResolvedValueOnce(token()).mockResolvedValueOnce(
    Response.json([
      {
        url: "https://www.igdb.com/games/celeste",
        genres: [{ name: "Platform" }, { name: "Indie" }, { name: "Genero Novo" }],
        platforms: [{ name: "Nintendo Switch" }, { name: "PC (Microsoft Windows)" }],
      },
    ]),
  );
  expect(await deFora({ fonte: "igdb", codigo: "26226" })).toEqual({
    link: { nome: "IGDB", url: "https://www.igdb.com/games/celeste" },
    generos: ["Plataforma", "Independente", "Genero Novo"],
    plataformas: ["Nintendo Switch", "PC (Microsoft Windows)"],
  });
  expect(rede.mock.calls[1][1]?.body).toBe(
    "fields url, genres.name, platforms.name; where id = 26226;",
  );
});

test("a resposta fica lembrada, mas uma falha não", async () => {
  const vinculo: Vinculo = { fonte: "imdb", codigo: "filme/tt0068646" };
  rede.mockRejectedValueOnce(new TypeError("sem internet"));
  expect(await deFora(vinculo)).toEqual({});
  rede.mockResolvedValueOnce(Response.json({ movie_results: [{ overview: "Agora sim." }] }));
  expect(await deFora(vinculo)).toEqual({ sinopse: "Agora sim." });
  expect(await deFora(vinculo)).toEqual({ sinopse: "Agora sim." });
  expect(rede).toHaveBeenCalledTimes(2);
});

test("item sem vínculo não pergunta a ninguém", async () => {
  expect(await deFora()).toEqual({});
  expect(rede).not.toHaveBeenCalled();
});
