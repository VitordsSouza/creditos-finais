"use client";

import { useState } from "react";
import type { Item } from "@/db/schema";
import { formatarNota, type Tipo } from "@/lib/dominio";
import { enderecoDaCapa } from "@/lib/endereco-da-capa";
import { ilustracaoDe } from "@/lib/ilustracoes";
import { Selo100 } from "./selo";

// Sem imagem, a cor de fundo diz o tipo do item.
const COR: Record<Tipo, string> = {
  filme: "bg-destaque text-sobre-destaque",
  serie: "bg-secundaria text-sobre-secundaria",
  jogo: "bg-elevada text-texto",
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

/** Dois círculos grandes, cortados pela borda. O mesmo título gera sempre a mesma estampa. */
function Estampa({ titulo }: { titulo: string }) {
  const n = semente(titulo);
  const x = 10 + (n % 9) * 10;
  return (
    <svg
      aria-hidden
      viewBox="0 0 100 150"
      preserveAspectRatio="xMidYMax slice"
      className="absolute inset-0 size-full fill-current"
    >
      <circle cx={x} cy={128 + (n % 4) * 6} r={58 + (n % 5) * 4} opacity={0.12} />
      <circle cx={100 - x} cy={146 - (n % 3) * 8} r={30 + (n % 7) * 2} opacity={0.18} />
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

type ItemComCapa = Pick<Item, "titulo" | "tipo" | "capaUrl"> & {
  /** Sem id é uma sugestão da busca, que ainda não tem cópia guardada. */
  id?: number;
  ano?: number | null;
};

/** Primeiro a cópia guardada aqui; depois, direto do site; por fim, a ilustração, se for um exemplo. */
function useImagem(item: ItemComCapa) {
  const [falharam, setFalharam] = useState<string[]>([]);
  const ilustracao = ilustracaoDe(item);
  const enderecos = [
    ...(item.capaUrl && item.id ? [enderecoDaCapa(item.id, item.capaUrl)] : []),
    ...(item.capaUrl ? [item.capaUrl] : []),
    ...(ilustracao ? [ilustracao.capa] : []),
  ];
  const endereco = enderecos.find((e) => !falharam.includes(e));
  return {
    larga: endereco === ilustracao?.capa ? ilustracao?.larga : undefined,
    imagem: endereco && {
      ref: repetirSeFalhou,
      src: endereco,
      draggable: false,
      onError: () => setFalharam((antes) => [...antes, endereco]),
    },
  };
}

export function Capa({
  item,
  compacta = false,
  comNota = false,
  comSelo = false,
}: {
  item: ItemComCapa & Pick<Item, "nota"> & Partial<Pick<Item, "completou100">>;
  /** Para capas pequenas: o título ocupa mais espaço. */
  compacta?: boolean;
  comNota?: boolean;
  /** Mostra se o jogo foi completado. Não combina com comNota: os dois usam o mesmo canto. */
  comSelo?: boolean;
}) {
  const { imagem } = useImagem(item);
  const nota = comNota && item.nota !== null && (
    <span className="absolute right-0 bottom-0 z-1 rounded-tl-canto rounded-br-canto bg-fundo px-1 text-detalhe font-semibold text-texto tabular-nums">
      {formatarNota(item.nota)}
    </span>
  );

  const selo = comSelo && item.completou100 && (
    <span className="absolute right-2 bottom-2 z-1 flex">
      <Selo100 />
    </span>
  );

  if (imagem) {
    return (
      <span className="relative block">
        {/* As capas já vêm no tamanho certo e podem ser de qualquer site: o next/image não ajudaria. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={imagem.src}
          {...imagem}
          alt={item.titulo}
          loading="lazy"
          className="aspect-2/3 w-full rounded-canto bg-elevada object-cover"
        />
        {nota}
        {selo}
      </span>
    );
  }

  return (
    <span
      className={`@container relative block aspect-2/3 w-full overflow-hidden rounded-canto ${COR[item.tipo]}`}
    >
      <Estampa titulo={item.titulo} />
      <span
        className="titulo relative block p-[8cqi] text-left leading-[1.05] text-balance break-words"
        style={{ fontSize: tamanhoTitulo(item.titulo, compacta) }}
      >
        {item.titulo}
      </span>
      {nota}
      {selo}
    </span>
  );
}

/** A imagem larga atrás do destaque. Sem uma própria, usa a capa ampliada e desfocada. */
export function Fundo({ item }: { item: ItemComCapa }) {
  const { imagem, larga } = useImagem(item);
  if (!imagem) {
    return (
      <span aria-hidden className={`absolute inset-0 ${COR[item.tipo]}`}>
        <Estampa titulo={item.titulo} />
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      key={imagem.src}
      {...imagem}
      src={larga ?? imagem.src}
      alt=""
      className={`absolute inset-0 size-full object-cover ${larga ? "object-top" : "scale-125 blur-2xl"}`}
    />
  );
}

/**
 * Moldura de uma capa que dá para escolher. Vai dentro do elemento clicável, que leva a classe
 * "group". A escolhida não sobe com o mouse: já está marcada.
 */
export function CapaEscolhivel({
  escolhida,
  className = "rounded-canto",
  children,
}: {
  /** "computador": marcada só quando a ficha está ao lado, sem ninguém ter escolhido ainda. */
  escolhida: boolean | "computador";
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`relative block transition-transform ${className} ${
        escolhida === true
          ? "marcada"
          : `group-sobre:-translate-y-1 group-apertado:translate-y-0 ${escolhida ? "lg:marcada" : ""}`
      }`}
    >
      {children}
    </span>
  );
}
