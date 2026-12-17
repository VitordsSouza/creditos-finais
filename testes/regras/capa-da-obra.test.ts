import { beforeEach, expect, test, vi } from "vitest";
import { acharCapa } from "@/lib/capa-da-obra";

const rede = vi.fn<typeof fetch>();
const pedidos = () => rede.mock.calls.map(([url]) => new URL(String(url)));

beforeEach(() => {
  rede.mockReset();
  vi.stubGlobal("fetch", rede);
  vi.stubEnv("TMDB_TOKEN", "");
  vi.stubEnv("OMDB_KEY", "");
});

test("sem chave, a série vem do TVmaze e o filme não pergunta a ninguém", async () => {
  rede.mockResolvedValueOnce(Response.json({ image: { original: "https://tvmaze.test/1.jpg" } }));
  expect(await acharCapa("serie/tt0903747")).toBe("https://tvmaze.test/1.jpg");
  expect(pedidos()[0].searchParams.get("imdb")).toBe("tt0903747");
  expect(await acharCapa("filme/tt0068646")).toBeNull();
  expect(rede).toHaveBeenCalledTimes(1);
});

test("com as chaves, o TMDB vem primeiro, em português", async () => {
  vi.stubEnv("TMDB_TOKEN", "a.b.c");
  vi.stubEnv("OMDB_KEY", "chave");
  rede.mockResolvedValueOnce(
    Response.json({ movie_results: [{ poster_path: "/p.jpg" }], tv_results: [] }),
  );
  expect(await acharCapa("filme/tt0068646")).toBe("https://image.tmdb.org/t/p/w500/p.jpg");
  expect(pedidos()[0].pathname).toBe("/3/find/tt0068646");
  expect(pedidos()[0].searchParams.get("language")).toBe("pt-BR");
});

test("uma fonte fora do ar ou sem a capa passa a vez", async () => {
  vi.stubEnv("TMDB_TOKEN", "a.b.c");
  vi.stubEnv("OMDB_KEY", "chave");
  rede
    .mockRejectedValueOnce(new TypeError("sem internet"))
    .mockResolvedValueOnce(new Response(null, { status: 404 }))
    .mockResolvedValueOnce(Response.json({ Poster: "https://omdb.test/1.jpg" }));
  expect(await acharCapa("serie/tt0903747")).toBe("https://omdb.test/1.jpg");
  expect(pedidos().map((u) => u.hostname)).toEqual([
    "api.themoviedb.org",
    "api.tvmaze.com",
    "www.omdbapi.com",
  ]);

  rede
    .mockResolvedValueOnce(Response.json({ movie_results: [] }))
    .mockResolvedValueOnce(Response.json({ Poster: "N/A" }));
  expect(await acharCapa("filme/tt0068646")).toBeNull();
});

test("um código que não é do IMDb não vira pedido", async () => {
  vi.stubEnv("TMDB_TOKEN", "a.b.c");
  for (const c of ["", "movie/550", "filme/tt1", "jogo/tt0068646", "filme/tt0068646/../x"]) {
    expect(await acharCapa(c), c).toBeNull();
  }
  expect(rede).not.toHaveBeenCalled();
});
