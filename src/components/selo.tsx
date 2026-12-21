import type { ComponentProps } from "react";
import { formatarNota, nomeCurto } from "@/lib/dominio";

const LETRA = "titulo grid place-items-center rounded-canto text-escura";

/** O nome da categoria. "faixa" preenche a altura do quadro; "pequeno" cabe em uma linha de texto. */
export function SeloTier({
  nome,
  cor,
  tamanho,
}: {
  nome: string;
  cor: string;
  tamanho: "faixa" | "pequeno";
}) {
  const faixa = nomeCurto(nome)
    ? "size-full text-subtitulo"
    : "size-full px-1 py-2 text-center text-detalhe hyphens-auto sm:text-corpo";
  return (
    <span
      className={`${LETRA} ${tamanho === "faixa" ? faixa : "min-h-7 min-w-7 px-1 text-corpo"}`}
      style={{ background: cor }}
    >
      <span className="max-w-full min-w-0 break-words">{nome}</span>
    </span>
  );
}

/** Botão que manda um item para a categoria. A cor não muda: quem responde é a moldura. */
export function BotaoTier({
  nome,
  cor,
  ligado,
  ...resto
}: { nome: string; cor: string; ligado: boolean } & Omit<
  ComponentProps<"button">,
  "className" | "children"
>) {
  return (
    <button
      type="button"
      aria-label={`Categoria ${nome}`}
      aria-pressed={ligado}
      className={`${LETRA} h-11 w-full px-1 text-center ${nomeCurto(nome) ? "text-corpo" : "text-detalhe"} ring-texto transition-shadow ring-inset sobre:ring-1 apertado:ring-2 aria-pressed:ring-2`}
      style={{ background: cor }}
      {...resto}
    >
      <span className="line-clamp-2 max-w-full min-w-0 break-words">{nome}</span>
    </button>
  );
}

/** Selo de jogo platinado. A Capa o põe no canto de baixo, longe do título. */
export function Selo100() {
  return (
    <span className="titulo rounded-canto bg-destaque px-2 py-1 text-detalhe text-sobre-destaque">
      Platina
    </span>
  );
}

/** A nota com a estrela. Sem nota, diz isso em palavras. */
export function Nota({ nota, grande = false }: { nota: number | null; grande?: boolean }) {
  if (nota === null) return <span className="block text-suave">Sem nota</span>;
  return (
    <span
      className={`titulo flex items-center tabular-nums ${grande ? "gap-2 text-titulo" : "gap-1 text-entrada"}`}
    >
      <svg aria-hidden viewBox="0 0 20 20" className="size-[1em] shrink-0 fill-estrela">
        <path d="m10 1 2.7 5.9 6.3.7-4.7 4.3 1.3 6.3L10 15l-5.6 3.2 1.3-6.3L1 7.6l6.3-.7z" />
      </svg>
      <span>
        <span className="sr-only">Nota </span>
        {formatarNota(nota)}
        {grande && <span className="ml-1 text-corpo font-normal text-suave"> de 10</span>}
      </span>
    </span>
  );
}
