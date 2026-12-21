import type { Vinculo } from "./dominio";

/** O que a busca automática devolve, venha de onde vier. */
export type Achado = {
  vinculo: Vinculo;
  titulo: string;
  /** Só quando é diferente do título em português. */
  original: string | null;
  ano: number | null;
  capaUrl: string | null;
  miniatura: string | null;
};

/** "aviso" explica de onde vieram os resultados quando não foi da fonte de sempre. */
export type RespostaBusca = { resultados: Achado[]; aviso?: string } | { erro: string };

export type SituacaoDoCatalogo = {
  /** "quando" é a data dos dados do IMDb, não a do download. */
  pronto: { quando: number; total: number } | null;
  /** Só enquanto está sendo baixado. */
  porcento: number | null;
  erro: string | null;
  /** Sem catálogo e sem a chave do TMDB, não há onde procurar filmes e séries. */
  semBusca: boolean;
  /** Com a chave, filmes e séries são buscados no TMDB, e o catálogo fica de reserva. */
  comTmdb: boolean;
};

/** Erro cuja mensagem pode ir direto para a tela. */
export class ErroDeBusca extends Error {}

/** Pede a um serviço de fora e traduz a falta de resposta para algo que a tela pode mostrar. */
export async function pedir(fonte: string, url: string | URL, opcoes?: RequestInit) {
  try {
    return await fetch(url, { ...opcoes, signal: AbortSignal.timeout(8000) });
  } catch {
    throw new ErroDeBusca(`O ${fonte} não respondeu. Confira a internet ou preencha à mão.`);
  }
}

export function comProblemas(fonte: string) {
  return new ErroDeBusca(`O ${fonte} está com problemas agora. Tente de novo ou preencha à mão.`);
}
