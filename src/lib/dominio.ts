export const TIPOS = ["filme", "serie", "jogo"] as const;
export type Tipo = (typeof TIPOS)[number];

export const NOME_TIPO: Record<Tipo, { um: string; varios: string }> = {
  filme: { um: "Filme", varios: "Filmes" },
  serie: { um: "Série", varios: "Séries" },
  jogo: { um: "Jogo", varios: "Jogos" },
};

export const FONTES = ["imdb", "tmdb", "igdb", "steam"] as const;
export type Fonte = (typeof FONTES)[number];
export type Vinculo = { fonte: Fonte; codigo: string };

/** Os códigos que a busca pode trazer para cada tipo. A Steam entra por outro caminho e não passa por aqui. */
const CODIGOS_DA_BUSCA: Record<Tipo, Partial<Record<string, RegExp>>> = {
  filme: { imdb: /^filme\/tt\d{7,}$/, tmdb: /^movie\/\d+$/ },
  serie: { imdb: /^serie\/tt\d{7,}$/, tmdb: /^tv\/\d+$/ },
  jogo: { igdb: /^\d+$/ },
};

/** Um vínculo só vale para o tipo de onde saiu: código de filme não serve para série. */
export function vinculoServe(tipo: Tipo, { fonte, codigo }: { fonte: string; codigo: string }) {
  return CODIGOS_DA_BUSCA[tipo][fonte]?.test(codigo) ?? false;
}

/**
 * Corrigir o título mantém o vínculo. Apagar tudo, ou escrever outro por cima, quer dizer que a
 * pessoa está falando de outra obra.
 */
export function trocouDeTitulo(antes: string, depois: string) {
  return depois.length <= 1 || (antes[0] !== depois[0] && antes.at(-1) !== depois.at(-1));
}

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
  tudo: "Filmes, séries e jogos",
  filme: "Só filmes",
  serie: "Só séries",
  jogo: "Só jogos",
  jogo100: "Só jogos 100%",
};

/** As páginas da coleção. Cada tipo mora em uma só. */
export const SECOES = ["filmesESeries", "jogos"] as const;
export type Secao = (typeof SECOES)[number];

export const TIPOS_DA_SECAO: Record<Secao, readonly [Tipo, ...Tipo[]]> = {
  filmesESeries: ["filme", "serie"],
  jogos: ["jogo"],
};

export const ENDERECO_DA_SECAO = {
  filmesESeries: "/filmes-e-series",
  jogos: "/jogos",
} as const satisfies Record<Secao, string>;

export function secaoDoTipo(tipo: Tipo): Secao {
  return SECOES.find((s) => TIPOS_DA_SECAO[s].includes(tipo))!;
}

/** A página do item, já com a ficha dele aberta. */
export function enderecoDoItem({ id, tipo }: { id: number; tipo: Tipo }) {
  return `${ENDERECO_DA_SECAO[secaoDoTipo(tipo)]}?item=${id}` as const;
}

/** As tier lists que interessam a cada página. O primeiro filtro é o sugerido ao criar uma lista. */
export const FILTROS_DA_SECAO: Record<Secao, readonly Filtro[]> = {
  filmesESeries: ["filme", "serie", "tudo"],
  jogos: ["jogo100", "jogo", "tudo"],
};

/** A linha embaixo do título da página. */
export function resumoDaSecao(secao: Secao, itens: { completou100: boolean }[]) {
  const total = itens.length;
  if (secao === "filmesESeries") {
    if (total === 0) return "Nenhum título guardado";
    return total === 1 ? "1 título guardado" : `${total} títulos guardados`;
  }
  if (total === 0) return "Nenhum jogo guardado";
  const cem = itens.filter((i) => i.completou100).length;
  const jogos = total === 1 ? "1 jogo" : `${total} jogos`;
  if (cem === 0) return jogos;
  return `${jogos}, ${cem} ${cem === 1 ? "completado" : "completados"} 100%`;
}

export type Posicoes = Record<Tier, number[]>;

export function passaNoFiltro(item: { tipo: Tipo; completou100: boolean }, filtro: Filtro) {
  if (filtro === "tudo") return true;
  if (filtro === "jogo100") return item.tipo === "jogo" && item.completou100;
  return item.tipo === filtro;
}

/** Uma nota de 0 a 10, com até uma casa. */
export function notaValida(nota: number) {
  return nota >= 0 && nota <= 10 && Math.round(nota * 10) / 10 === nota;
}

export function formatarNota(nota: number | null) {
  if (nota === null) return "–";
  return nota.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}
