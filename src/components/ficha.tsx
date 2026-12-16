import type { ResumoLista } from "@/db/consultas";
import type { Item } from "@/db/schema";
import { formatarNota, NOME_TIPO, TIERS } from "@/lib/dominio";
import { Botao, BotaoLink } from "./botao";
import { Capa } from "./capa";
import { SeloTier } from "./selo";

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
      className={`moldura bg-fundo max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-20 max-lg:max-h-[70dvh] max-lg:overflow-y-auto max-lg:border-x-0 max-lg:border-b-0 lg:sticky lg:top-topo ${
        aberta ? "" : "max-lg:hidden"
      }`}
    >
      <div className="p-4">
        <div className="flex gap-4">
          <div className="w-28 shrink-0">
            <Capa item={item} />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="titulo text-subtitulo break-words">{item.titulo}</h2>
            <p className="mt-1 text-detalhe text-suave">
              {NOME_TIPO[item.tipo].um}
              {item.ano && ` de ${item.ano}`}
            </p>
            <p className="mt-3">
              <span className="sr-only">Nota </span>
              <span className="titulo text-titulo tabular-nums">
                {item.nota === null ? "Sem nota" : formatarNota(item.nota)}
              </span>
            </p>
            {item.completou100 && <p className="mt-2 font-semibold">Completado 100%</p>}
          </div>
        </div>

        {item.comentario && <p className="mt-4 whitespace-pre-line">{item.comentario}</p>}
        {item.concluidoEm && (
          <p className="mt-3 text-detalhe text-suave">
            Terminei em {item.concluidoEm.split("-").reverse().join("/")}
          </p>
        )}

        {posicoes.length > 0 && (
          <ul className="mt-4 grid gap-1 border-t border-linha pt-3">
            {posicoes.map(({ lista, tier }) => (
              <li key={lista.id}>
                <BotaoLink
                  variante="link"
                  href={`/tier-lists/${lista.id}`}
                  className="w-full gap-2"
                >
                  <SeloTier tier={tier} tamanho="pequeno" />
                  <span className="min-w-0 font-normal break-words">{lista.nome}</span>
                </BotaoLink>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-4 flex gap-2">
          <Botao onClick={aoEditar} className="flex-1">
            Editar
          </Botao>
          <Botao variante="texto" onClick={aoFechar} className="lg:hidden">
            Fechar
          </Botao>
        </div>
      </div>
    </section>
  );
}
