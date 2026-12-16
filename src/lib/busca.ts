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

export type RespostaBusca = { resultados: Achado[] } | { erro: string };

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
