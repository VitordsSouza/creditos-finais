"use client";

import { useState } from "react";
import type { Item } from "@/db/schema";
import { formatarNota, type Tipo } from "@/lib/dominio";
import { enderecoDaCapa } from "@/lib/endereco-da-capa";

// Sem imagem, a cor de fundo diz o tipo do item. As outras três formam a estampa.
const COR: Record<Tipo, { fundo: string; estampa: [string, string, string] }> = {
  filme: {
    fundo: "bg-destaque text-sobre-destaque",
    estampa: ["var(--secundaria)", "var(--papel)", "var(--escura)"],
  },
  serie: {
    fundo: "bg-secundaria text-sobre-secundaria",
    estampa: ["var(--destaque)", "var(--papel)", "var(--escura)"],
  },
  jogo: {
    fundo: "bg-texto text-fundo",
    estampa: ["var(--destaque)", "var(--secundaria)", "var(--fundo)"],
  },
};

/** Tamanho do título: proporcional à capa para caber na metade de cima, mas com um teto fixo. */
function tamanhoTitulo(titulo: string, compacta: boolean) {
  const maiorPalavra = Math.max(...titulo.split(/\s+/).map((p) => p.length));
  const [teto, area] = compacta ? [23, 8000] : [18, 6400];
  const proporcao = Math.min(teto, 84 / (0.62 * maiorPalavra), Math.sqrt(area / titulo.length));
  return `min(${proporcao}cqi, ${compacta ? "0.8125rem" : "1.25rem"})`;
}

function semente(titulo: string) {
  let n = 7;
  for (const letra of titulo) n = (n * 31 + letra.codePointAt(0)!) % 9973;
  return n;
}

/** Estampa geométrica de impresso antigo. O mesmo título gera sempre a mesma. */
function Estampa({ titulo, cores }: { titulo: string; cores: [string, string, string] }) {
  const n = semente(titulo);
  const [a, b, c] = cores;
  const faixas = [a, b, c, a];

  return (
    <svg viewBox="0 0 100 150" aria-hidden className="absolute inset-0 size-full">
      {n % 4 === 0 &&
        faixas.map((cor, i) => <circle key={i} cx={50} cy={150} r={54 - i * 13} fill={cor} />)}
      {n % 4 === 1 &&
        faixas.map((cor, i) => (
          <path
            key={i}
            d={`M${16 + i * 10} 152V${124}A${50 - i * 10} ${50 - i * 10} 0 0 1 66 ${74 + i * 10}H102`}
            fill="none"
            stroke={cor}
            strokeWidth={10}
          />
        ))}
      {n % 4 === 2 &&
        Array.from({ length: 12 }, (_, i) => {
          const giro = ((n >> (i % 7)) + i) % 4;
          const x = (i % 4) * 25;
          const y = 75 + Math.floor(i / 4) * 25;
          return (
            <path
              key={i}
              d="M0 0H25A25 25 0 0 1 0 25Z"
              fill={cores[(i + Math.floor(i / 4)) % 3]}
              transform={`translate(${x} ${y}) rotate(${giro * 90} 12.5 12.5)`}
            />
          );
        })}
      {n % 4 === 3 && (
        <>
          <circle cx={36} cy={108} r={30} fill={a} />
          <path d="M0 108H100V150H0Z" fill={b} />
          <path d="M6 108A30 30 0 0 0 66 108Z" fill={c} />
          <path d="M0 120H100M0 130H100M0 140H100" stroke={a} strokeWidth={3} />
        </>
      )}
    </svg>
  );
}

/**
 * Uma capa que falhou antes de a página ficar interativa não avisou ninguém. Pedir de novo faz o
 * erro acontecer outra vez, agora com o onError ouvindo.
 */
function repetirSeFalhou(img: HTMLImageElement | null) {
  if (img?.complete && img.naturalWidth === 0) img.setAttribute("src", img.src);
}

export function Capa({
  item,
  compacta = false,
  comNota = false,
}: {
  /** Sem id é uma sugestão da busca, que ainda não tem cópia guardada. */
  item: Pick<Item, "titulo" | "tipo" | "capaUrl" | "nota"> & { id?: number };
  /** Para capas pequenas: o título ocupa mais espaço. */
  compacta?: boolean;
  comNota?: boolean;
}) {
  const [falharam, setFalharam] = useState<string[]>([]);
  // Primeiro a cópia guardada aqui; se não houver, direto do site; se nem isso, a estampa.
  const enderecos = item.capaUrl
    ? [...(item.id ? [enderecoDaCapa(item.id, item.capaUrl)] : []), item.capaUrl]
    : [];
  const endereco = enderecos.find((e) => !falharam.includes(e));
  const { fundo, estampa } = COR[item.tipo];
  const nota = comNota && item.nota !== null && (
    <span className="absolute right-0 bottom-0 z-1 rounded-tl-[2px] bg-fundo px-1 text-xs font-bold text-texto tabular-nums">
      {formatarNota(item.nota)}
    </span>
  );

  if (endereco) {
    return (
      <span className="lombada relative block">
        {/* As capas já vêm no tamanho certo e podem ser de qualquer site: o next/image não ajudaria. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={endereco}
          ref={repetirSeFalhou}
          src={endereco}
          alt={item.titulo}
          draggable={false}
          loading="lazy"
          onError={() => setFalharam((antes) => [...antes, endereco])}
          className="aspect-2/3 w-full rounded-[2px] bg-superficie object-cover"
        />
        {nota}
      </span>
    );
  }

  return (
    <span
      className={`lombada @container relative block aspect-2/3 w-full overflow-hidden rounded-[2px] ${fundo}`}
    >
      <Estampa titulo={item.titulo} cores={estampa} />
      <span
        className="titulo relative block py-[8cqi] pr-[6cqi] pl-[10cqi] text-left leading-[1.05] text-balance break-words"
        style={{ fontSize: tamanhoTitulo(item.titulo, compacta) }}
      >
        {item.titulo}
      </span>
      {nota}
    </span>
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
