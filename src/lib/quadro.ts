import { TIERS, type Posicoes, type Tier } from "./dominio";

/** Uma faixa da tier list, ou a fila dos que ainda não foram classificados. */
export type Area = Tier | "fila";
export type Estado = Record<Area, number[]>;

const AREAS: Area[] = [...TIERS, "fila"];

export const ehArea = (id: unknown): id is Area => AREAS.includes(id as Area);

/** Quem não está em nenhuma faixa vai para a fila. */
export function montarEstado(posicoes: Posicoes, ids: number[]): Estado {
  const usados = new Set(TIERS.flatMap((t) => posicoes[t]));
  return { ...posicoes, fila: ids.filter((id) => !usados.has(id)) };
}

/** Aceita o id de um item ou o da própria área. */
export function areaDe(estado: Estado, id: unknown): Area | undefined {
  return ehArea(id) ? id : AREAS.find((a) => estado[a].includes(id as number));
}

/** Sem índice, entra no fim da área. */
export function mover(
  estado: Estado,
  id: number,
  destino: Area,
  indice = estado[destino].length,
): Estado {
  const origem = areaDe(estado, id);
  if (!origem) return estado;
  const novo = { ...estado, [origem]: estado[origem].filter((i) => i !== id) };
  const alvo = [...novo[destino]];
  alvo.splice(indice, 0, id);
  return { ...novo, [destino]: alvo };
}

/** Troca de lugar com quem está ao lado. Nas pontas, devolve o mesmo estado. */
export function deslocar(estado: Estado, id: number, passo: -1 | 1): Estado {
  const area = areaDe(estado, id);
  if (!area) return estado;
  const para = estado[area].indexOf(id) + passo;
  if (para < 0 || para >= estado[area].length) return estado;
  return mover(estado, id, area, para);
}

/** Quem recebe a vez quando o item sai da área: o próximo ou, no fim, o anterior. */
export function vizinhoDe(estado: Estado, id: number): number | undefined {
  const area = areaDe(estado, id);
  if (!area) return undefined;
  const i = estado[area].indexOf(id);
  return estado[area][i + 1] ?? estado[area][i - 1];
}
