import type { ItemDaColecao } from "@/db/consultas";
import { acharRepetido } from "./repetidos";

export type JogoDaSteam = {
  codigo: string;
  titulo: string;
  ano: number | null;
  capaUrl: string;
  minutos: number;
  /** Nulo quando o jogo não tem conquistas, ou quando a Steam não respondeu sobre ele. */
  conquistas: { feitas: number; total: number } | null;
  semResposta: boolean;
  /** Todas as conquistas feitas. */
  platinado: boolean;
};

/** O que a coleção precisa para guardar um jogo escolhido. */
export type Escolhido = Pick<JogoDaSteam, "codigo" | "titulo" | "ano" | "capaUrl" | "platinado">;

type Destino<T> =
  /** Já está na coleção, sem nada a ganhar. */
  | { acao: "nada" }
  /** Já está na coleção e ganha só a marca de platinado. */
  | { acao: "platina"; item: T; mesmoAno: boolean }
  /** "parecido" tem o mesmo nome e outro ano. */
  | { acao: "novo"; parecido: T | null };

/**
 * O que acontece com a coleção se este jogo for trazido. O ano da Steam é o da chegada à loja: God of
 * War, de 2018, lá é de 2022. Por isso outro ano não prova que são jogos diferentes, e quem decide é a pessoa.
 */
export function destinoNaColecao<T extends ItemDaColecao>(
  { codigo, titulo, ano, platinado }: Omit<Escolhido, "capaUrl">,
  colecao: T[],
): Destino<T> {
  const candidato = {
    id: null,
    tipo: "jogo" as const,
    titulo,
    vinculo: { fonte: "steam" as const, codigo },
  };
  const certo = acharRepetido({ ...candidato, ano }, colecao);
  const achado = certo ?? acharRepetido({ ...candidato, ano: null }, colecao);
  if (!achado) return { acao: "novo", parecido: null };
  if (platinado && !achado.item.completou100) {
    return { acao: "platina", item: achado.item, mesmoAno: certo !== null };
  }
  return certo ? { acao: "nada" } : { acao: "novo", parecido: achado.item };
}

export type JogoParaTrazer = JogoDaSteam & {
  /** Sobre o que já está na coleção com este nome. */
  recado: string | null;
  /** Já vem escolhido. */
  marcado: boolean;
};

export type Leitura = {
  platinados: JogoParaTrazer[];
  outros: JogoParaTrazer[];
  /** Quantos ficaram de fora por já estarem na coleção. */
  naColecao: number;
};

/** Uma linha da resposta de /api/steam, que chega aos poucos. */
export type NoticiaDaSteam =
  { feitos: number; total: number } | { erro: string } | { pronto: Leitura };

/** Separa os que podem ser trazidos, dos mais jogados para os menos jogados. */
export function separar(jogos: JogoDaSteam[], colecao: ItemDaColecao[]): Leitura {
  const leitura: Leitura = { platinados: [], outros: [], naColecao: 0 };
  for (const jogo of jogos.toSorted((a, b) => b.minutos - a.minutos)) {
    const destino = destinoNaColecao(jogo, colecao);
    if (destino.acao === "nada") {
      leitura.naColecao++;
      continue;
    }
    let recado: string | null = null;
    let certeza = true;
    if (destino.acao === "platina") {
      certeza = destino.mesmoAno;
      recado = `Já está na coleção${certeza ? "" : `, de ${destino.item.ano}`}. Ganha a platina.`;
    } else if (destino.parecido) {
      certeza = false;
      recado = `Há um de ${destino.parecido.ano} na coleção.`;
    }
    leitura[jogo.platinado ? "platinados" : "outros"].push({
      ...jogo,
      recado,
      marcado: jogo.platinado && certeza,
    });
  }
  return leitura;
}
