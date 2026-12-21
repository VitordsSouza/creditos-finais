import { comProblemas, ErroDeBusca, pedir, type Achado } from "./busca";

const CAMINHO = { filme: "movie", serie: "tv" } as const;
export type TipoTmdb = keyof typeof CAMINHO;

type Resultado = {
  id: number;
  // Filmes usam title e release_date; séries usam name e first_air_date.
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  release_date?: string;
  first_air_date?: string;
  poster_path: string | null;
};

export const temTmdb = () => Boolean(process.env.TMDB_TOKEN?.trim());

export async function pedirAoTmdb(caminho: string, parametros: Record<string, string>) {
  const chave = process.env.TMDB_TOKEN?.trim() ?? "";
  const url = new URL(`https://api.themoviedb.org/3${caminho}`);
  url.search = String(new URLSearchParams({ ...parametros, language: "pt-BR" }));
  // O TMDB dá duas credenciais: o token longo (um JWT, com pontos) e a chave curta. As duas servem.
  const ehToken = chave.includes(".");
  if (!ehToken) url.searchParams.set("api_key", chave);

  return pedir("TMDB", url, {
    headers: ehToken ? { Authorization: `Bearer ${chave}` } : undefined,
  });
}

/** Ano no fim do texto vira filtro, como no catálogo: "duna 1984". */
const PARAMETRO_DO_ANO = { filme: "primary_release_year", serie: "first_air_date_year" } as const;

export async function buscarNoTmdb(tipo: TipoTmdb, texto: string): Promise<Achado[]> {
  const [, nome, ano] = /^(.*\S)\s+((?:18|19|20)\d\d)$/.exec(texto) ?? [null, texto, null];
  const resposta = await pedirAoTmdb(`/search/${CAMINHO[tipo]}`, {
    query: nome,
    include_adult: "false",
    ...(ano && { [PARAMETRO_DO_ANO[tipo]]: ano }),
  });
  if (resposta.status === 401) {
    throw new ErroDeBusca("O TMDB recusou a chave. Confira o TMDB_TOKEN no arquivo .env.local.");
  }
  if (!resposta.ok) throw comProblemas("TMDB");

  const { results } = (await resposta.json()) as { results: Resultado[] };
  return results.slice(0, 8).map((r) => {
    const titulo = r.title ?? r.name ?? "";
    const original = r.original_title ?? r.original_name ?? "";
    const capa = (largura: string) =>
      r.poster_path && `https://image.tmdb.org/t/p/${largura}${r.poster_path}`;
    return {
      vinculo: { fonte: "tmdb", codigo: `${CAMINHO[tipo]}/${r.id}` },
      titulo,
      original: original && original !== titulo ? original : null,
      ano: Number((r.release_date ?? r.first_air_date)?.slice(0, 4)) || null,
      capaUrl: capa("w500"),
      miniatura: capa("w154"),
    };
  });
}
