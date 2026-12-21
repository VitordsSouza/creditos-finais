import { useId, type ComponentProps, type CSSProperties } from "react";
import { escreverNota } from "@/lib/nota";

const CAIXA =
  "block min-h-11 w-full rounded-canto border border-suave bg-fundo px-3 text-texto transition-colors placeholder:text-texto/60 disabled:cursor-default disabled:border-dashed disabled:text-suave aria-invalid:border-texto aria-invalid:ring-1 aria-invalid:ring-texto aria-invalid:ring-inset sobre:border-texto";

type Comum = {
  rotulo: string;
  /** Aparece junto do campo, que ganha a moldura forte. */
  erro?: string;
};

function ComRotulo({
  rotulo,
  erro,
  emGrade = false,
  children,
}: Comum & {
  emGrade?: boolean;
  children: (ligar: { "aria-invalid"?: true; "aria-describedby"?: string }) => React.ReactNode;
}) {
  const id = useId();
  return (
    <div className={emGrade ? "contents" : undefined}>
      <label className="grid gap-1">
        {rotulo}
        {children(erro ? { "aria-invalid": true, "aria-describedby": id } : {})}
      </label>
      {erro && (
        <p
          id={id}
          role="alert"
          className={`mt-1 text-detalhe font-semibold ${emGrade ? "col-span-full row-start-2" : ""}`}
        >
          {erro}
        </p>
      )}
    </div>
  );
}

/**
 * Campo de uma linha. Com "emGrade", divide uma grade com o que estiver ao lado: o erro desce para a
 * linha de baixo, com a largura toda. "nota" é isso com o número maior.
 */
export function Entrada({
  rotulo,
  erro,
  nota = false,
  emGrade = nota,
  ...resto
}: Partial<Comum> & { nota?: boolean; emGrade?: boolean } & Omit<
    ComponentProps<"input">,
    "className"
  >) {
  // Sem rótulo à vista, o nome vem do aria-label, como na Selecao.
  if (!rotulo) return <input className={`${CAIXA} text-corpo`} {...resto} />;
  return (
    <ComRotulo rotulo={rotulo} erro={erro} emGrade={emGrade}>
      {(ligar) => (
        <input
          className={`${CAIXA} ${nota ? "titulo text-subtitulo" : "text-entrada"}`}
          {...ligar}
          {...resto}
        />
      )}
    </ComRotulo>
  );
}

export function AreaDeTexto({
  rotulo,
  erro,
  ...resto
}: Comum & Omit<ComponentProps<"textarea">, "className">) {
  return (
    <ComRotulo rotulo={rotulo} erro={erro}>
      {(ligar) => <textarea className={`${CAIXA} py-2 text-entrada`} {...ligar} {...resto} />}
    </ComRotulo>
  );
}

/** A busca do topo. Precisa de aria-label. */
export function CampoDeBusca(props: Omit<ComponentProps<"input">, "type" | "className">) {
  return (
    <span className="relative block">
      <svg
        aria-hidden
        viewBox="0 0 20 20"
        className="pointer-events-none absolute top-3 left-3 size-5 fill-none stroke-suave stroke-2"
      >
        <circle cx={8.5} cy={8.5} r={6} />
        <path d="m13 13 5 5" />
      </svg>
      <input
        type="search"
        autoComplete="off"
        className="block h-11 w-full rounded-canto border border-transparent bg-superficie pr-3 pl-12 text-entrada text-texto transition-colors placeholder:text-suave sobre:border-suave"
        {...props}
      />
    </span>
  );
}

/** Sem "rotulo", precisa de aria-label. */
export function Selecao({
  rotulo,
  erro,
  ligada,
  ...resto
}: Partial<Comum> & {
  /** Um filtro em uso: ganha a moldura forte. */
  ligada?: boolean;
} & Omit<ComponentProps<"select">, "className">) {
  if (!rotulo) {
    return (
      <select
        data-ligada={ligada || undefined}
        className={`${CAIXA} text-corpo data-ligada:border-texto data-ligada:font-semibold data-ligada:ring-1 data-ligada:ring-texto data-ligada:ring-inset`}
        {...resto}
      />
    );
  }
  return (
    <ComRotulo rotulo={rotulo} erro={erro}>
      {(ligar) => <select className={`${CAIXA} text-corpo`} {...ligar} {...resto} />}
    </ComRotulo>
  );
}

/** Escolha de uma entre poucas opções, todas à vista. */
export function Opcao({
  nome,
  "data-estado": estado,
  ...resto
}: { nome: string; "data-estado"?: string } & Omit<ComponentProps<"input">, "type" | "className">) {
  return (
    <label
      data-estado={estado}
      className="relative flex min-h-11 items-center justify-center rounded-canto border border-suave px-3 font-semibold transition-colors has-checked:border-texto has-checked:bg-texto has-checked:text-fundo has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-texto has-disabled:cursor-default has-disabled:border-dashed has-disabled:text-suave sobre:not-has-checked:not-has-disabled:bg-elevada apertado:not-has-checked:not-has-disabled:bg-linha"
    >
      <input type="radio" className="sr-only" {...resto} />
      {nome}
    </label>
  );
}

export function Marcacao({
  rotulo,
  ...resto
}: { rotulo: string } & Omit<ComponentProps<"input">, "type" | "className">) {
  return (
    <label className="flex min-h-11 items-center gap-3 font-semibold has-disabled:cursor-default has-disabled:text-suave">
      <input type="checkbox" className="size-5 accent-secundaria" {...resto} />
      {rotulo}
    </label>
  );
}

/** A marcação no canto de uma capa. Precisa de aria-label. Quem a usa desenha o foco em volta do cartão. */
export function MarcacaoNaCapa(props: Omit<ComponentProps<"input">, "type" | "className">) {
  return (
    <span className="absolute top-2 left-2 z-1 grid size-11 place-items-center rounded-canto bg-fundo">
      <input
        type="checkbox"
        className="size-5 scroll-mt-topo scroll-mb-barra accent-secundaria"
        {...props}
      />
    </span>
  );
}

const ESCALA = Array.from({ length: 11 }, (_, i) => i);

/** A régua de 0 a 10. Sem nota, fica sem marcador. Precisa de aria-label. */
export function Regua({
  nota,
  ...resto
}: { nota: number | null } & Omit<
  ComponentProps<"input">,
  "type" | "min" | "max" | "step" | "value" | "className" | "style"
>) {
  return (
    <span className="relative block self-start pt-6">
      <input
        type="range"
        min={0}
        max={10}
        step={0.1}
        value={nota ?? 0}
        aria-valuetext={nota === null ? "Sem nota" : escreverNota(nota)}
        data-vazia={nota === null || undefined}
        className="block w-full regua"
        style={{ "--parte": (nota ?? 0) / 10 } as CSSProperties}
        {...resto}
      />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-between text-detalhe text-suave tabular-nums"
      >
        {ESCALA.map((n) => (
          <span key={n} className="w-5 text-center">
            {n}
          </span>
        ))}
      </span>
    </span>
  );
}

export type ErroDeCampo = { campo?: string; texto: string };

/**
 * Procura o primeiro campo que o navegador recusa (vazio, número fora do limite, data incompleta).
 * O texto vem do data-erro de cada campo, no lugar do balão padrão do navegador.
 */
export function primeiroErro(formulario: HTMLFormElement): ErroDeCampo | undefined {
  for (const campo of formulario.elements) {
    if (campo instanceof HTMLInputElement && !campo.validity.valid) {
      return { campo: campo.name, texto: campo.dataset.erro ?? campo.validationMessage };
    }
  }
}

/** Leva a pessoa até o campo que precisa de correção. */
export function focarCampo(formulario: HTMLFormElement, nome?: string) {
  const campo = nome ? formulario.elements.namedItem(nome) : null;
  if (campo instanceof HTMLElement) campo.focus();
}
