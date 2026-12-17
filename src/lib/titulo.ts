// Usado também por scripts/catalogo.ts, que roda fora do Next: não importe nada do app aqui.

/**
 * Deixa um título só com o que importa para achar: "Velozes & Furiosos" e "velozes e furiosos" viram
 * a mesma coisa. Vale para o que está no catálogo e para o que a pessoa digita.
 */
export function palavras(titulo: string) {
  const todas = titulo
    .normalize("NFD")
    .toLowerCase()
    .replace(/[\p{M}'’]/gu, "")
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
  const semLigacao = todas.filter((p) => p !== "e" && p !== "and");
  return semLigacao.length ? semLigacao : todas;
}

const ARTIGOS = new Set("o a os as um uma the an la el le les los las il".split(" "));

/** "A Grande Família" e "grande família" são o mesmo título. */
export function semArtigo(termos: string[]) {
  return termos.length > 1 && ARTIGOS.has(termos[0]) ? termos.slice(1) : termos;
}

const NUMEROS: Record<string, string> = {};
[
  "um one",
  "dois two ii",
  "tres three iii",
  "quatro four iv",
  "cinco five v",
  "seis six vi",
  "sete seven vii",
  "oito eight viii",
  "nove nine ix",
].forEach((nomes, i) => nomes.split(" ").forEach((nome) => (NUMEROS[nome] = String(i + 1))));

/** "Parte Dois" e "Parte II" viram "parte 2". */
export const comAlgarismos = (termos: string[]) => termos.map((t) => NUMEROS[t] ?? t);
