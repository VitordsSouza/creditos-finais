import Link from "next/link";
import type { ComponentProps } from "react";

const CAIXA =
  "inline-flex min-h-11 items-center justify-center rounded-canto border px-4 text-corpo font-semibold whitespace-nowrap transition-colors disabled:cursor-default disabled:border-dashed disabled:border-suave disabled:bg-transparent disabled:text-suave";

const LINK =
  "inline-flex min-h-11 items-center text-corpo font-semibold underline-offset-4 apertado:decoration-2 disabled:cursor-default disabled:text-suave disabled:decoration-dashed";

const VARIANTE = {
  /** A ação mais importante da tela. No máximo uma por vez. */
  principal: `${CAIXA} border-transparent bg-secundaria text-sobre-secundaria sobre:bg-secundaria-sobre apertado:bg-secundaria-apertada`,
  contorno: `${CAIXA} border-suave sobre:bg-elevada apertado:bg-linha`,
  texto: `${CAIXA} border-transparent text-suave sobre:bg-elevada apertado:bg-linha apertado:text-texto`,
  /** No lugar de um cartão que ainda não existe, com o tamanho dele. */
  espaco: `${CAIXA} aspect-2/1 w-full border-dashed border-suave text-suave sobre:border-texto sobre:bg-superficie sobre:text-texto apertado:bg-linha`,
  /** Parece um link: para navegar. */
  link: `${LINK} sobre:underline apertado:underline`,
  /** Ação discreta no meio da página. O traço fixo diz que dá para clicar. */
  apoio: `${LINK} text-suave underline sobre:text-texto`,
};

export type Visual = { variante?: keyof typeof VARIANTE };

/** Em className, só o lugar do botão na tela (margem, largura). A aparência é da variante. */
export function Botao({
  variante = "contorno",
  type = "button",
  className = "",
  ...resto
}: Visual & ComponentProps<"button">) {
  return <button type={type} className={`${VARIANTE[variante]} ${className}`} {...resto} />;
}

export function BotaoLink({
  variante = "contorno",
  className = "",
  ...resto
}: Visual & ComponentProps<typeof Link>) {
  return <Link className={`${VARIANTE[variante]} ${className}`} {...resto} />;
}

/** Link do topo. O da página atual fica com o fundo preenchido. */
export function LinkDePagina({
  atual,
  ...resto
}: {
  /** "page" na própria página; "true" em outra que fica dentro dela. */
  atual?: "page" | "true";
} & Omit<ComponentProps<typeof Link>, "className">) {
  return (
    <Link
      aria-current={atual}
      className="inline-flex min-h-11 items-center rounded-canto px-3 font-semibold whitespace-nowrap transition-colors aria-[current]:bg-elevada aria-[current]:text-realce sobre:bg-superficie apertado:bg-linha"
      {...resto}
    />
  );
}

/** Um dos filtros de uma fileira. O escolhido fica preenchido. */
export function Filtro({
  nome,
  total,
  ligado,
  ...resto
}: { nome: string; total: number; ligado: boolean } & Omit<
  ComponentProps<"button">,
  "className" | "children"
>) {
  return (
    <button
      type="button"
      aria-pressed={ligado}
      className="min-h-11 rounded-pleno border border-suave px-4 font-semibold whitespace-nowrap transition-colors aria-pressed:border-texto aria-pressed:bg-texto aria-pressed:text-fundo sobre:not-aria-pressed:bg-superficie apertado:not-aria-pressed:bg-linha"
      {...resto}
    >
      {nome} <span className="font-normal tabular-nums">{total}</span>
    </button>
  );
}

/** Seta de uma fileira ou do destaque. Fica sempre sobre uma imagem, então é sempre escura. */
export function Seta({
  lado,
  className = "",
  ...resto
}: { lado: "antes" | "depois"; "aria-label": string } & Omit<
  ComponentProps<"button">,
  "children"
>) {
  return (
    <button
      type="button"
      data-modo="escuro"
      className={`sobre-imagem absolute z-1 grid h-16 w-11 place-items-center rounded-canto border border-suave bg-fundo/70 text-texto transition-colors sobre:bg-fundo sobre:text-realce apertado:border-texto ${lado === "antes" ? "left-0" : "right-0"} ${className}`}
      {...resto}
    >
      <svg aria-hidden viewBox="0 0 18 26" className="w-4 fill-none stroke-current stroke-3">
        <path d={lado === "antes" ? "M14 3 4 13l10 10" : "m4 3 10 10L4 23"} />
      </svg>
    </button>
  );
}

/** Um número da escala de 0 a 10. Os que ficam abaixo da nota dada também ficam pintados. */
export function BotaoNota({
  valor,
  nota,
  ...resto
}: { valor: number; nota: number | null } & Omit<
  ComponentProps<"button">,
  "className" | "children" | "value"
>) {
  return (
    <button
      type="button"
      aria-label={`Nota ${valor}`}
      aria-pressed={valor === nota}
      className={`titulo h-12 rounded-canto border-2 text-subtitulo tabular-nums transition-colors aria-pressed:border-texto aria-pressed:bg-texto aria-pressed:text-destaque ${
        nota !== null && valor < nota
          ? "border-secundaria bg-secundaria text-sobre-secundaria sobre:bg-secundaria-sobre"
          : "border-texto sobre:not-aria-pressed:bg-texto/15 apertado:not-aria-pressed:bg-texto/30"
      }`}
      {...resto}
    >
      {valor}
    </button>
  );
}
