export const TIPOS = ["filme", "serie", "jogo"] as const;
export type Tipo = (typeof TIPOS)[number];

export const NOME_TIPO: Record<Tipo, { um: string; varios: string }> = {
  filme: { um: "Filme", varios: "Filmes" },
  serie: { um: "Série", varios: "Séries" },
  jogo: { um: "Jogo", varios: "Jogos" },
};

export const TIERS = ["S", "A", "B", "C", "D", "E", "F"] as const;
export type Tier = (typeof TIERS)[number];

/** A ordem clássica das tier lists, em tons de tinta impressa. */
export const COR_TIER: Record<Tier, string> = {
  S: "#E2715F",
  A: "#EBA158",
  B: "#E8CE62",
  C: "#8DB871",
  D: "#74A9C4",
  E: "#8A89C2",
  F: "#C888B4",
};

export const FILTROS = ["tudo", "filme", "serie", "jogo", "jogo100"] as const;
export type Filtro = (typeof FILTROS)[number];

export const NOME_FILTRO: Record<Filtro, string> = {
  tudo: "Tudo da coleção",
  filme: "Só filmes",
  serie: "Só séries",
  jogo: "Só jogos",
  jogo100: "Só jogos 100%",
};

export type Posicoes = Record<Tier, number[]>;

export function passaNoFiltro(item: { tipo: Tipo; completou100: boolean }, filtro: Filtro) {
  if (filtro === "tudo") return true;
  if (filtro === "jogo100") return item.tipo === "jogo" && item.completou100;
  return item.tipo === filtro;
}

export function formatarNota(nota: number | null) {
  if (nota === null) return "–";
  return nota.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}
