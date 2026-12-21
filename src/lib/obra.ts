import "server-only";
import { pastaDeDetalhes } from "@/db/arquivo";
import type { Vinculo } from "./dominio";
import { guardarDetalhes, lerDetalhes } from "./detalhes";
import { detalhesNoCatalogo } from "./catalogo";
import { detalhesNoIgdb, temIgdb } from "./igdb";
import { pedirAoTmdb, temTmdb } from "./tmdb";

/** O que se sabe da obra fora da coleção. Cada parte vazia quando a fonte não tem ou não responde. */
export type Obra = {
  original: string | null;
  /** Ano em que a série terminou. */
  fim: number | null;
  /** Em minutos. Nas séries, a de um episódio. */
  duracao: number | null;
  generos: string[];
  plataformas: string[];
  sinopse: string | null;
  link: { nome: string; url: string } | null;
};

const NADA: Obra = {
  original: null,
  fim: null,
  duracao: null,
  generos: [],
  plataformas: [],
  sinopse: null,
  link: null,
};

/** O que vem do computador: rápido, sem esperar a internet. */
export function obraNoCatalogo(vinculos: Vinculo[]): Obra {
  const imdb = vinculos.find((v) => v.fonte === "imdb");
  if (imdb) {
    const codigo = imdb.codigo.split("/")[1];
    const link = { nome: "IMDb", url: `https://www.imdb.com/title/${codigo}/` };
    return { ...NADA, ...detalhesNoCatalogo(imdb.codigo), link };
  }
  const tmdb = vinculos.find((v) => v.fonte === "tmdb");
  if (tmdb)
    return { ...NADA, link: { nome: "TMDB", url: `https://www.themoviedb.org/${tmdb.codigo}` } };
  const steam = vinculos.find((v) => v.fonte === "steam");
  if (steam) {
    const url = `https://store.steampowered.com/app/${steam.codigo}/`;
    return { ...NADA, link: { nome: "Steam", url } };
  }
  return NADA;
}

type TmdbObra = {
  overview?: string;
  runtime?: number;
  episode_run_time?: number[];
  genres?: { name: string }[];
};

type TmdbDetalhe = TmdbObra & {
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  status?: string;
  last_air_date?: string;
  external_ids?: { imdb_id?: string | null };
};

/** Obra que não existe na fonte dá nulo. Qualquer outro problema é erro, para não ser guardado como "sem dados". */
async function json<T>(resposta: Response) {
  if (resposta.status === 404) return null;
  if (!resposta.ok) throw new Error(`TMDB respondeu ${resposta.status}`);
  return (await resposta.json()) as T;
}

/** Só o que veio preenchido, para não apagar o que o catálogo sabe. */
function cheios(obra: Partial<Obra>): Partial<Obra> {
  return Object.fromEntries(
    Object.entries(obra).filter(
      ([, v]) => v !== null && v !== undefined && v !== "" && !(Array.isArray(v) && !v.length),
    ),
  );
}

/**
 * Um pedido só traz o que a ficha mostra e o código do IMDb, que liga o item ao catálogo e acha repetidos.
 * Nulo quando não há chave ou o TMDB não responde.
 */
export async function detalharNoTmdb(
  codigo: string,
): Promise<{ obra: Partial<Obra>; imdb: Vinculo | null } | null> {
  if (!temTmdb()) return null;
  try {
    const obra = await json<TmdbDetalhe>(
      await pedirAoTmdb(`/${codigo}`, { append_to_response: "external_ids" }),
    );
    if (!obra) return null;
    const titulo = obra.title ?? obra.name;
    const original = obra.original_title ?? obra.original_name;
    const terminou = obra.status === "Ended" || obra.status === "Canceled";
    const tt = obra.external_ids?.imdb_id;
    return {
      obra: cheios({
        sinopse: obra.overview,
        duracao: obra.runtime || obra.episode_run_time?.[0],
        generos: obra.genres?.map((g) => g.name),
        original: original !== titulo ? original : null,
        fim: terminou ? Number(obra.last_air_date?.slice(0, 4)) || null : null,
      }),
      imdb:
        tt && /^tt\d{7,}$/.test(tt)
          ? { fonte: "imdb", codigo: `${codigo.startsWith("movie/") ? "filme" : "serie"}/${tt}` }
          : null,
    };
  } catch {
    return null;
  }
}

/** A sinopse em português, e o resto que um item antigo, ligado ao TMDB, não tem no catálogo. */
async function noTmdb({ fonte, codigo }: Vinculo): Promise<Partial<Obra>> {
  if (!temTmdb()) return {};
  if (fonte === "imdb") {
    const [tipo, tt] = codigo.split("/");
    const achados = await json<{ movie_results?: TmdbObra[]; tv_results?: TmdbObra[] }>(
      await pedirAoTmdb(`/find/${tt}`, { external_source: "imdb_id" }),
    );
    const obra = (tipo === "filme" ? achados?.movie_results : achados?.tv_results)?.[0];
    return { sinopse: obra?.overview || null };
  }
  const detalhe = await detalharNoTmdb(codigo);
  if (!detalhe) throw new Error("O TMDB não respondeu");
  return detalhe.obra;
}

/** De quem os detalhes vêm. O TMDB, quando o item tem os dois, traz mais que a sinopse. */
function principal(vinculos: Vinculo[]) {
  return (["igdb", "tmdb", "imdb"] as const)
    .map((fonte) => vinculos.find((v) => v.fonte === fonte))
    .find(Boolean);
}

/** O nome do arquivo de detalhes de um item. Nulo quando não há de onde buscar. */
export function chaveDosDetalhes(vinculos: Vinculo[]) {
  const v = principal(vinculos);
  return v ? `${v.fonte}/${v.codigo}` : null;
}

async function deFora(vinculo: Vinculo): Promise<Partial<Obra>> {
  if (vinculo.fonte === "igdb") {
    const jogo = await detalhesNoIgdb(vinculo.codigo);
    return jogo ? { ...jogo, link: jogo.link ? { nome: "IGDB", url: jogo.link } : null } : {};
  }
  return noTmdb(vinculo);
}

// Sem chave, a fonte não é chamada, e o vazio não deve ser guardado como se fosse a resposta.
const semChave = (v: Vinculo) => (v.fonte === "igdb" ? !temIgdb() : !temTmdb());

/** Do arquivo, se houver; senão, da internet, e guarda. Um arquivo velho serve e é renovado sem esperar. */
async function guardadaOuDeFora(vinculo: Vinculo, chave: string): Promise<Partial<Obra>> {
  const pasta = pastaDeDetalhes();
  const guardada = pasta && (await lerDetalhes<Partial<Obra>>(pasta, chave));
  if (guardada) {
    if (guardada.velho) void guardarDeFora(vinculo, chave).catch(() => {});
    return guardada.dados;
  }
  return guardarDeFora(vinculo, chave);
}

async function guardarDeFora(vinculo: Vinculo, chave: string) {
  const obra = await deFora(vinculo);
  const pasta = pastaDeDetalhes();
  if (pasta && !semChave(vinculo)) await guardarDetalhes(pasta, chave, obra);
  return obra;
}

/** O que já foi lido fica lembrado enquanto o app está aberto. */
const global = globalThis as unknown as { __obras?: Map<string, Promise<Partial<Obra>>> };
const lembradas = (global.__obras ??= new Map());

/** O que vem de fora do computador. Uma falha não fica lembrada: a próxima visita tenta de novo. */
export function obraDeFora(vinculos: Vinculo[]): Promise<Partial<Obra>> {
  const vinculo = principal(vinculos);
  const chave = chaveDosDetalhes(vinculos);
  if (!vinculo || !chave) return Promise.resolve({});
  let pedido = lembradas.get(chave);
  if (!pedido) {
    pedido = guardadaOuDeFora(vinculo, chave).catch(() => {
      lembradas.delete(chave);
      return {};
    });
    lembradas.set(chave, pedido);
  }
  return pedido;
}

/** Ao adicionar: guarda o que já veio do TMDB, ou busca agora, sem fazer a pessoa esperar. */
export function guardarObra(vinculos: Vinculo[], doTmdb?: Partial<Obra>) {
  const chave = chaveDosDetalhes(vinculos);
  const pasta = pastaDeDetalhes();
  if (!chave || !pasta) return;
  if (doTmdb && chave.startsWith("tmdb/")) {
    lembradas.set(chave, Promise.resolve(doTmdb));
    void guardarDetalhes(pasta, chave, doTmdb).catch(() => {});
  } else void obraDeFora(vinculos);
}
