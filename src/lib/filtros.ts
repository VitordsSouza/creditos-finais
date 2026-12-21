import type { Item } from "@/db/schema";
import { NOME_TIPO, TIPOS_DA_SECAO, type Secao } from "./dominio";

type Opcao<T> = { valor: string; nome: string; passa: (i: T) => boolean };

/** Os botões de cada página, depois de "Tudo". */
export const GRUPOS: Record<Secao, readonly Opcao<Pick<Item, "tipo" | "completou100">>[]> = {
  filmesESeries: TIPOS_DA_SECAO.filmesESeries.map((tipo) => ({
    valor: tipo,
    nome: NOME_TIPO[tipo].varios,
    passa: (i) => i.tipo === tipo,
  })),
  jogos: [
    { valor: "cem", nome: "Platinados", passa: (i) => i.completou100 },
    { valor: "outros", nome: "Sem platina", passa: (i) => !i.completou100 },
  ],
};

export const FAIXAS_DE_NOTA: readonly Opcao<Pick<Item, "nota">>[] = [
  { valor: "9", nome: "Nota 9 ou mais", passa: ({ nota }) => nota !== null && nota >= 9 },
  {
    valor: "7",
    nome: "Nota de 7 a 8,9",
    passa: ({ nota }) => nota !== null && nota >= 7 && nota < 9,
  },
  { valor: "0", nome: "Nota abaixo de 7", passa: ({ nota }) => nota !== null && nota < 7 },
  { valor: "sem", nome: "Sem nota", passa: ({ nota }) => nota === null },
];

const decadaDe = (ano: number) => Math.floor(ano / 10) * 10;

/** Só as décadas que existem na coleção, da mais nova para a mais antiga. */
export function decadasDe(itens: Pick<Item, "ano">[]): Opcao<Pick<Item, "ano">>[] {
  const decadas = new Set(itens.flatMap((i) => (i.ano === null ? [] : decadaDe(i.ano))));
  return [...decadas]
    .sort((a, b) => b - a)
    .map((decada) => ({
      valor: String(decada),
      nome: `Anos ${decada}`,
      passa: ({ ano }) => ano !== null && decadaDe(ano) === decada,
    }));
}

const alfabeto = new Intl.Collator("pt-BR");
const porTitulo = (a: Item, b: Item) => alfabeto.compare(a.titulo, b.titulo);

/** O que falta (nota, data ou ano) vai sempre para o fim. */
export const ORDENS = {
  recentes: { nome: "Adicionados por último", comparar: (a, b) => b.id - a.id },
  terminados: {
    nome: "Terminados por último",
    comparar: (a, b) => alfabeto.compare(b.concluidoEm ?? "", a.concluidoEm ?? "") || b.id - a.id,
  },
  nota: {
    nome: "Maior nota",
    comparar: (a, b) => (b.nota ?? -1) - (a.nota ?? -1) || porTitulo(a, b),
  },
  lancamento: {
    nome: "Lançamento mais novo",
    comparar: (a, b) => (b.ano ?? -1) - (a.ano ?? -1) || porTitulo(a, b),
  },
  titulo: { nome: "Título", comparar: porTitulo },
} satisfies Record<string, { nome: string; comparar: (a: Item, b: Item) => number }>;

export type Ordem = keyof typeof ORDENS;

export function lerOrdem(valor: string | undefined): Ordem {
  return valor && Object.hasOwn(ORDENS, valor) ? (valor as Ordem) : "recentes";
}

/** Em cookie, e não no localStorage, para o servidor já mandar a página na ordem certa. */
export const cookieDaOrdem = (secao: Secao) => `ordem-${secao}`;

export function guardarOrdem(secao: Secao, ordem: Ordem) {
  document.cookie = `${cookieDaOrdem(secao)}=${ordem}; path=/; max-age=31536000; samesite=lax`;
}
