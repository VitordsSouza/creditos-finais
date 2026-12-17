import "server-only";
import { pedirAoTmdb, temTmdb } from "./tmdb";

type Tipo = "filme" | "serie";

async function json<T>(url: string | URL): Promise<T | null> {
  const resposta = await fetch(url, { signal: AbortSignal.timeout(5000) });
  return resposta.ok ? ((await resposta.json()) as T) : null;
}

async function noTmdb(tipo: Tipo, codigo: string) {
  if (!temTmdb()) return null;
  const resposta = await pedirAoTmdb(`/find/${codigo}`, { external_source: "imdb_id" });
  if (!resposta.ok) return null;
  type Obras = { poster_path: string | null }[];
  const achados = (await resposta.json()) as { movie_results?: Obras; tv_results?: Obras };
  const capa = (tipo === "filme" ? achados.movie_results : achados.tv_results)?.[0]?.poster_path;
  return capa ? `https://image.tmdb.org/t/p/w500${capa}` : null;
}

async function noTvmaze(tipo: Tipo, codigo: string) {
  if (tipo !== "serie") return null;
  const serie = await json<{ image: { original?: string } | null }>(
    `https://api.tvmaze.com/lookup/shows?imdb=${codigo}`,
  );
  return serie?.image?.original ?? null;
}

async function noOmdb(_: Tipo, codigo: string) {
  const chave = process.env.OMDB_KEY?.trim();
  if (!chave) return null;
  const url = new URL("https://www.omdbapi.com/");
  url.searchParams.set("apikey", chave);
  url.searchParams.set("i", codigo);
  const obra = await json<{ Poster?: string }>(url);
  return obra?.Poster ?? null;
}

/**
 * Procura a capa pelo código do IMDb ("filme/tt0068646"), na ordem de preferência. Uma fonte fora do
 * ar só passa a vez: a capa é um complemento e nunca impede o cadastro.
 */
export async function acharCapa(vinculo: string): Promise<string | null> {
  const [, tipo, codigo] = vinculo.match(/^(filme|serie)\/(tt\d{7,})$/) ?? [];
  if (!codigo) return null;
  for (const fonte of [noTmdb, noTvmaze, noOmdb]) {
    const capa = await fonte(tipo as Tipo, codigo).catch(() => null);
    // O OMDb escreve "N/A" quando não tem.
    if (capa && /^https?:\/\//.test(capa)) return capa;
  }
  return null;
}
