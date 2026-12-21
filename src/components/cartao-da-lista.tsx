import Link from "next/link";
import type { ResumoLista } from "@/db/consultas";
import type { Item } from "@/db/schema";
import { COR_DA_CATEGORIA, nomeCurto, passaNoFiltro } from "@/lib/dominio";
import { Capa } from "./capa";
import { SeloTier } from "./selo";

/** A lista com as três capas mais bem classificadas. Faltando, completa com o que ainda vai entrar. */
export function CartaoDaLista({ lista, itens }: { lista: ResumoLista; itens: Item[] }) {
  const classificados = lista.categorias.flatMap((c) => lista.porTier[c.codigo].map((i) => i.id));
  const capas = [
    ...classificados.flatMap((id) => itens.find((i) => i.id === id) ?? []),
    ...itens.filter((i) => passaNoFiltro(i, lista.filtro) && !classificados.includes(i.id)),
  ].slice(0, 3);

  return (
    <Link href={`/tier-lists/${lista.id}`} className="group block rounded-cartao">
      <span
        aria-hidden
        className="relative grid grid-cols-3 gap-1 overflow-hidden rounded-cartao sombreada"
      >
        {Array.from({ length: 3 }, (_, i) =>
          capas[i] ? (
            <Capa key={i} item={capas[i]} />
          ) : (
            <span key={i} className="block aspect-2/3 rounded-canto bg-superficie" />
          ),
        )}
        <span className="absolute bottom-3 left-3 z-1 flex gap-1">
          {lista.categorias.map(
            ({ codigo, nome }, i) =>
              lista.porTier[codigo].length > 0 && (
                <SeloTier
                  key={codigo}
                  nome={nomeCurto(nome) ? nome : ""}
                  cor={COR_DA_CATEGORIA[i]}
                  tamanho="pequeno"
                />
              ),
          )}
        </span>
      </span>
      <span className="mt-3 block text-entrada font-semibold break-words underline-offset-4 group-sobre:underline group-apertado:decoration-2">
        {lista.nome}
      </span>
      <span className="block text-detalhe text-suave">
        {classificados.length} de {lista.total} classificados
      </span>
    </Link>
  );
}
