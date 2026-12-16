/** Uma nota escrita à mão: 8, 8,5 ou 8.5. Serve também de "pattern" do campo. */
export const PADRAO_DA_NOTA = String.raw`\s*(10([.,]0?)?|\d([.,]\d?)?)\s*`;

export const ERRO_DA_NOTA = "A nota vai de 0 a 10, com uma casa depois da vírgula.";

const INTEIRO = new RegExp(`^${PADRAO_DA_NOTA}$`);

/** Nulo quando está em branco, e undefined quando não é uma nota. */
export function lerNota(texto: string): number | null | undefined {
  if (!texto.trim()) return null;
  return INTEIRO.test(texto) ? Number(texto.replace(",", ".")) : undefined;
}

export const escreverNota = (nota: number) => String(nota).replace(".", ",");

/** O mouse anda de meio em meio ponto: um décimo na régua seria pequeno demais para acertar. */
export const aoMeioPonto = (nota: number) => Math.round(nota * 2) / 2;

const PASSOS: Record<string, number> = {
  ArrowUp: 0.1,
  ArrowRight: 0.1,
  ArrowDown: -0.1,
  ArrowLeft: -0.1,
  PageUp: 1,
  PageDown: -1,
  Home: -10,
  End: 10,
};

/** A nota depois de uma tecla na régua, ou undefined quando a tecla não mexe nela. */
export function notaPelaTecla(tecla: string, nota: number | null) {
  const passo = PASSOS[tecla];
  if (passo === undefined) return undefined;
  return Math.min(10, Math.max(0, Math.round(((nota ?? 0) + passo) * 10) / 10));
}
