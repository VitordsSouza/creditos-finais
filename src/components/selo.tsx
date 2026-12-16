import type { ComponentProps } from "react";
import { COR_TIER, formatarNota, type Tier } from "@/lib/dominio";

const LETRA = "titulo grid place-items-center rounded-canto text-escura";

/** A letra do tier. "faixa" preenche a altura do quadro; "pequeno" cabe em uma linha de texto. */
export function SeloTier({ tier, tamanho }: { tier: Tier; tamanho: "faixa" | "pequeno" }) {
  return (
    <span
      className={`${LETRA} ${tamanho === "faixa" ? "size-full text-subtitulo" : "size-7 shrink-0 text-corpo"}`}
      style={{ background: COR_TIER[tier] }}
    >
      {tier}
    </span>
  );
}

/** Botão que manda um item para o tier. A cor não muda: quem responde é a moldura. */
export function BotaoTier({
  tier,
  ligado,
  ...resto
}: { tier: Tier; ligado: boolean } & Omit<ComponentProps<"button">, "className" | "children">) {
  return (
    <button
      type="button"
      aria-label={`Tier ${tier}`}
      aria-pressed={ligado}
      className={`${LETRA} h-11 w-full text-corpo ring-texto transition-shadow ring-inset sobre:ring-1 apertado:ring-2 aria-pressed:ring-2`}
      style={{ background: COR_TIER[tier] }}
      {...resto}
    >
      {tier}
    </button>
  );
}

/** Selo de jogo completado. A Capa o põe no canto de baixo, longe do título. */
export function Selo100() {
  return (
    <span className="titulo rounded-canto bg-destaque px-2 py-1 text-detalhe text-sobre-destaque">
      <span className="sr-only">Completado </span>100%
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
