import Link from "next/link";
import type { ComponentProps } from "react";

const CAIXA =
  "inline-flex min-h-11 items-center justify-center rounded-canto border px-4 text-corpo font-semibold whitespace-nowrap transition-colors disabled:cursor-default disabled:border-dashed disabled:border-suave disabled:bg-transparent disabled:text-suave";

const LINK =
  "inline-flex min-h-11 items-center text-corpo font-semibold underline-offset-4 apertado:decoration-2 disabled:cursor-default disabled:text-suave disabled:decoration-dashed";

const VARIANTE = {
  /** A ação mais importante da tela. No máximo uma por vez. */
  principal: `${CAIXA} border-transparent bg-secundaria text-sobre-secundaria sobre:bg-secundaria-sobre apertado:bg-secundaria-apertada`,
  contorno: `${CAIXA} border-suave sobre:bg-superficie apertado:bg-linha`,
  texto: `${CAIXA} border-transparent text-suave sobre:bg-superficie apertado:bg-linha apertado:text-texto`,
  /** Parece um link: para navegar. */
  link: `${LINK} sobre:underline apertado:underline`,
  /** Ação discreta no meio da página. O traço fixo diz que dá para clicar. */
  apoio: `${LINK} text-suave underline sobre:text-texto`,
};

type Visual = { variante?: keyof typeof VARIANTE };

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

const ABA =
  "min-h-11 border-b-2 border-transparent text-corpo font-semibold text-suave transition-colors sobre:border-linha sobre:text-texto apertado:border-suave";

/** Link do topo. O da página atual ganha o mesmo traço forte do filtro escolhido. */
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
      className={`${ABA} inline-flex items-center aria-[current]:border-texto aria-[current]:text-texto`}
      {...resto}
    />
  );
}

/** Um dos filtros de uma fileira. O escolhido ganha o traço forte embaixo. */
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
      className={`${ABA} aria-pressed:border-texto aria-pressed:text-texto`}
      {...resto}
    >
      {nome} <span className="font-normal tabular-nums">{total}</span>
    </button>
  );
}
