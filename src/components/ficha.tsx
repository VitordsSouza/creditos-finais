import Link from "next/link";
import type { ResumoLista } from "@/db/consultas";
import type { Item } from "@/db/schema";
import { COR_TIER, formatarNota, NOME_TIPO, TIERS } from "@/lib/dominio";
import { Capa } from "./capa";

/** Detalhes do item escolhido. Ao lado no computador; gaveta de baixo no celular. */
export function Ficha({
  item,
  listas,
  aberta,
  aoEditar,
  aoFechar,
}: {
  item: Item;
  listas: ResumoLista[];
  /** No celular a gaveta só aparece depois de um toque. */
  aberta: boolean;
  aoEditar: () => void;
  aoFechar: () => void;
}) {
  const posicoes = listas.flatMap((lista) => {
    const tier = TIERS.find((t) => lista.porTier[t].some((i) => i.id === item.id));
    return tier ? [{ lista, tier }] : [];
  });

  return (
    <section
      aria-label={`Ficha de ${item.titulo}`}
      className={`border-3 border-double border-texto bg-fundo max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-20 max-lg:max-h-[70dvh] max-lg:overflow-y-auto max-lg:border-x-0 max-lg:border-b-0 lg:sticky lg:top-21 lg:rounded-[3px] ${
        aberta ? "" : "max-lg:hidden"
      }`}
    >
      <div className="p-5">
        <div className="flex gap-4">
          <div className="w-28 shrink-0">
            <Capa item={item} />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="titulo text-lg leading-tight break-words">{item.titulo}</h2>
            <p className="mt-1 text-sm text-suave">
              {NOME_TIPO[item.tipo].um}
              {item.ano && ` de ${item.ano}`}
            </p>
            <p className="mt-3">
              <span className="sr-only">Nota </span>
              <span className="titulo text-2xl leading-none tabular-nums">
                {item.nota === null ? "Sem nota" : formatarNota(item.nota)}
              </span>
            </p>
            {item.completou100 && <p className="mt-2 text-sm font-semibold">Completado 100%</p>}
          </div>
        </div>

        {item.comentario && <p className="mt-4 whitespace-pre-line">{item.comentario}</p>}
        {item.concluidoEm && (
          <p className="mt-3 text-sm text-suave">
            Terminei em {item.concluidoEm.split("-").reverse().join("/")}
          </p>
        )}

        {posicoes.length > 0 && (
          <ul className="mt-4 grid gap-1 border-t border-linha pt-3">
            {posicoes.map(({ lista, tier }) => (
              <li key={lista.id}>
                <Link
                  href={`/tier-lists/${lista.id}`}
                  className="flex min-h-11 items-center gap-2 text-sm underline-offset-4 hover:underline"
                >
                  <span
                    className="titulo grid size-7 shrink-0 place-items-center rounded-[3px] text-sm text-black"
                    style={{ background: COR_TIER[tier] }}
                  >
                    {tier}
                  </span>
                  <span className="min-w-0 break-words">{lista.nome}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-5 flex gap-2">
          <button type="button" onClick={aoEditar} className="botao flex-1 border border-suave">
            Editar
          </button>
          <button type="button" onClick={aoFechar} className="botao text-suave lg:hidden">
            Fechar
          </button>
        </div>
      </div>
    </section>
  );
}
