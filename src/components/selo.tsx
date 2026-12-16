import type { ComponentProps } from "react";
import { COR_TIER, type Tier } from "@/lib/dominio";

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

/** Selo de jogo completado, no estilo dos adesivos de prateleira. */
export function Selo100() {
  const pontas = Array.from({ length: 32 }, (_, i) => {
    const raio = i % 2 ? 41 : 48;
    const angulo = (i * Math.PI) / 16;
    return `${(50 + raio * Math.cos(angulo)).toFixed(1)},${(50 + raio * Math.sin(angulo)).toFixed(1)}`;
  }).join(" ");

  return (
    <svg
      viewBox="0 0 100 100"
      role="img"
      aria-label="Completado 100%"
      className="size-13 -rotate-12"
    >
      <polygon
        points={pontas}
        fill="var(--secundaria)"
        stroke="var(--fundo)"
        strokeWidth={4}
        strokeLinejoin="round"
      />
      <text
        x={50}
        y={59}
        textAnchor="middle"
        fontSize={27}
        fill="var(--sobre-secundaria)"
        className="titulo"
      >
        100%
      </text>
    </svg>
  );
}
