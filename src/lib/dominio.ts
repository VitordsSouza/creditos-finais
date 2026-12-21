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

/** Uma categoria de uma tier list. O código não muda nunca; o nome é o que a pessoa escreve. */
export type Categoria = { codigo: string; nome: string };

/** Com que toda lista começa. */
export const CATEGORIAS_INICIAIS: Categoria[] = ["S", "A", "B", "C", "D", "E", "F"].map(
  (letra) => ({
    codigo: letra,
    nome: letra,
  }),
);

/** A cor segue a ordem da categoria, da melhor para a pior, em tons de tinta impressa. */
export const COR_DA_CATEGORIA = [
  "#E2715F",
  "#EBA158",
  "#E8CE62",
  "#8DB871",
  "#74A9C4",
  "#8A89C2",
  "#C888B4",
  "#7FBFB0",
  "#B99A7E",
  "#A8A8A2",
];

export const MINIMO_DE_CATEGORIAS = 2;
export const MAXIMO_DE_CATEGORIAS = COR_DA_CATEGORIA.length;
export const MAXIMO_DO_NOME = 40;

/** Cabe no quadradinho, como o S clássico. */
export const nomeCurto = (nome: string) => [...nome].length <= 2;

/**
 * A letra vale quando é o nome inteiro de uma categoria. Os números contam de cima para baixo, com o
 * 0 na décima.
 */
export function categoriaDaTecla(categorias: Categoria[], tecla: string): Categoria | undefined {
  const letra = tecla.toUpperCase();
  return (
    categorias.find((c) => c.nome.toUpperCase() === letra) ??
    (/^\d$/.test(tecla) ? categorias[(Number(tecla) + 9) % 10] : undefined)
  );
}

export const FILTROS = ["tudo", "filme", "serie", "jogo", "jogo100"] as const;
export type Filtro = (typeof FILTROS)[number];

export const NOME_FILTRO: Record<Filtro, string> = {
  tudo: "Filmes, séries e jogos",
  filme: "Só filmes",
  serie: "Só séries",
  jogo: "Só jogos",
  jogo100: "Só jogos platinados",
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

/** A ficha do item, em página própria. */
export function enderecoDoItem({ id }: { id: number }) {
  return `/item/${id}` as const;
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
  const platinados = itens.filter((i) => i.completou100).length;
  const jogos = total === 1 ? "1 jogo" : `${total} jogos`;
  if (platinados === 0) return jogos;
  return `${jogos}, ${platinados} ${platinados === 1 ? "platinado" : "platinados"}`;
}

/** Os itens de cada categoria, pelo código dela. */
export type Posicoes = Record<string, number[]>;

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
