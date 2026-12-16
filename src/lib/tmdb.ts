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

export async function buscarNoTmdb(tipo: TipoTmdb, texto: string): Promise<Achado[]> {
  const chave = process.env.TMDB_TOKEN?.trim();
  if (!chave) {
    throw new ErroDeBusca(
      "A busca está desligada: falta a chave do TMDB no arquivo .env.local. Dá para preencher à mão.",
    );
  }

  const url = new URL(`https://api.themoviedb.org/3/search/${CAMINHO[tipo]}`);
  url.searchParams.set("query", texto);
  url.searchParams.set("language", "pt-BR");
  url.searchParams.set("include_adult", "false");
  // O TMDB dá duas credenciais: o token longo (um JWT, com pontos) e a chave curta. As duas servem.
  const ehToken = chave.includes(".");
  if (!ehToken) url.searchParams.set("api_key", chave);

  const resposta = await pedir("TMDB", url, {
    headers: ehToken ? { Authorization: `Bearer ${chave}` } : undefined,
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
