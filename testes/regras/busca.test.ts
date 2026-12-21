import { beforeEach, expect, test, vi } from "vitest";

const responder = (corpo: unknown, status = 200) => Response.json(corpo, { status });
const rede = vi.fn<typeof fetch>();

// O token do IGDB fica guardado no módulo, então cada teste carrega um novo.
beforeEach(() => {
  vi.resetModules();
  rede.mockReset();
  vi.stubGlobal("fetch", rede);
  vi.stubEnv("TMDB_TOKEN", "a.b.c");
  vi.stubEnv("IGDB_CLIENT_ID", "id");
  vi.stubEnv("IGDB_CLIENT_SECRET", "segredo");
});

const tmdb = async (...a: Parameters<typeof import("@/lib/tmdb").buscarNoTmdb>) =>
  (await import("@/lib/tmdb")).buscarNoTmdb(...a);
const igdb = async (texto: string) => (await import("@/lib/igdb")).buscarNoIgdb(texto);
const pedido = (n: number) => ({
  url: String(rede.mock.calls[n][0]),
  opcoes: rede.mock.calls[n][1],
});

test("TMDB: traduz filme e série para o mesmo formato", async () => {
  rede.mockResolvedValueOnce(
    responder({
      results: [
        {
          id: 1,
          title: "Parasita",
          original_title: "기생충",
          release_date: "2019-05-30",
          poster_path: "/p.jpg",
        },
      ],
    }),
  );
  expect(await tmdb("filme", "para sita&x")).toEqual([
    {
      vinculo: { fonte: "tmdb", codigo: "movie/1" },
      titulo: "Parasita",
      original: "기생충",
      ano: 2019,
      capaUrl: "https://image.tmdb.org/t/p/w500/p.jpg",
      miniatura: "https://image.tmdb.org/t/p/w154/p.jpg",
    },
  ]);
  const url = new URL(pedido(0).url);
  expect(url.pathname).toBe("/3/search/movie");
  expect(url.searchParams.get("query")).toBe("para sita&x");
  expect(url.searchParams.get("language")).toBe("pt-BR");

  rede.mockResolvedValueOnce(
    responder({
      results: [
        { id: 2, name: "Dark", original_name: "Dark", first_air_date: "", poster_path: null },
      ],
    }),
  );
  expect(await tmdb("serie", "dark")).toEqual([
    {
      vinculo: { fonte: "tmdb", codigo: "tv/2" },
      titulo: "Dark",
      original: null,
      ano: null,
      capaUrl: null,
      miniatura: null,
    },
  ]);
});

test("TMDB: um ano no fim do texto vira filtro de ano", async () => {
  rede.mockImplementation(async () => Response.json({ results: [] }));
  await tmdb("filme", "duna 1984");
  await tmdb("serie", "dark 2017");
  await tmdb("filme", "1917");
  const [filme, serie, soAno] = rede.mock.calls.map(([url]) => new URL(String(url)).searchParams);
  expect([filme.get("query"), filme.get("primary_release_year")]).toEqual(["duna", "1984"]);
  expect([serie.get("query"), serie.get("first_air_date_year")]).toEqual(["dark", "2017"]);
  expect([soAno.get("query"), soAno.get("primary_release_year")]).toEqual(["1917", null]);
});

test("TMDB: o token longo vai no cabeçalho e a chave curta no endereço", async () => {
  rede.mockImplementation(async () => responder({ results: [] }));
  await tmdb("filme", "x");
  expect(pedido(0).opcoes?.headers).toEqual({ Authorization: "Bearer a.b.c" });
  expect(pedido(0).url).not.toContain("a.b.c");

  vi.stubEnv("TMDB_TOKEN", "curta");
  await tmdb("filme", "x");
  expect(new URL(pedido(1).url).searchParams.get("api_key")).toBe("curta");
});

test("TMDB: cada problema tem a sua mensagem", async () => {
  rede.mockResolvedValueOnce(responder({}, 401));
  await expect(tmdb("filme", "x")).rejects.toThrow("recusou a chave");
  rede.mockResolvedValueOnce(responder({}, 500));
  await expect(tmdb("filme", "x")).rejects.toThrow("está com problemas");
  rede.mockRejectedValueOnce(new TypeError("sem internet"));
  await expect(tmdb("filme", "x")).rejects.toThrow("não respondeu");
  expect(rede).toHaveBeenCalledTimes(3);
});

test("IGDB: traduz o resultado e reaproveita o token", async () => {
  rede
    .mockResolvedValueOnce(responder({ access_token: "t1", expires_in: 5000 }))
    .mockResolvedValueOnce(
      responder([
        { id: 7, name: "Celeste", first_release_date: 1516838400, cover: { image_id: "co1" } },
        { id: 8, name: "Sem capa" },
      ]),
    )
    .mockResolvedValueOnce(responder([]));

  expect(await igdb('cele"ste\\')).toEqual([
    {
      vinculo: { fonte: "igdb", codigo: "7" },
      titulo: "Celeste",
      original: null,
      ano: 2018,
      capaUrl: "https://images.igdb.com/igdb/image/upload/t_cover_big_2x/co1.jpg",
      miniatura: "https://images.igdb.com/igdb/image/upload/t_cover_small_2x/co1.jpg",
    },
    {
      vinculo: { fonte: "igdb", codigo: "8" },
      titulo: "Sem capa",
      original: null,
      ano: null,
      capaUrl: null,
      miniatura: null,
    },
  ]);
  // Aspas e barras do título não podem encerrar o texto da consulta.
  expect(pedido(1).opcoes?.body).toContain('search "cele ste ";');

  await igdb("hades");
  expect(rede).toHaveBeenCalledTimes(3);
});

test("IGDB: token cancelado é renovado uma vez, sem insistir", async () => {
  rede
    .mockResolvedValueOnce(responder({ access_token: "velho", expires_in: 5000 }))
    .mockResolvedValueOnce(responder({}, 401))
    .mockResolvedValueOnce(responder({ access_token: "novo", expires_in: 5000 }))
    .mockResolvedValueOnce(responder([]));
  expect(await igdb("x")).toEqual([]);
  expect(pedido(3).opcoes?.headers).toMatchObject({ Authorization: "Bearer novo" });

  rede.mockReset();
  rede
    .mockResolvedValueOnce(responder({}, 401))
    .mockResolvedValueOnce(responder({ access_token: "outro", expires_in: 5000 }))
    .mockResolvedValueOnce(responder({}, 401));
  await expect(igdb("x")).rejects.toThrow("recusou a credencial");
  expect(rede).toHaveBeenCalledTimes(3);
});

test("IGDB: credencial ausente ou errada é explicada", async () => {
  rede.mockResolvedValueOnce(responder({}, 403));
  await expect(igdb("x")).rejects.toThrow("Twitch recusou");
  vi.stubEnv("IGDB_CLIENT_SECRET", "");
  await expect(igdb("x")).rejects.toThrow("falta a credencial");
});
