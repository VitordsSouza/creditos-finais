import type { ResumoLista } from "@/db/consultas";
import { FILTROS_DA_SECAO, type Secao } from "@/lib/dominio";
import { MiniaturaDaLista } from "./miniatura-da-lista";
import { NovaLista } from "./nova-lista";

/** Ao lado da coleção: as tier lists que recebem itens desta página. */
export function PainelListas({ secao, listas }: { secao: Secao; listas: ResumoLista[] }) {
  return (
    <aside aria-labelledby="titulo-listas">
      <h2 id="titulo-listas" className="titulo text-subtitulo">
        Tier lists
      </h2>
      {listas.length === 0 ? (
        <p className="mt-2 text-suave">
          Compare itens entre si, do S ao F. A posição aqui não muda as notas.
        </p>
      ) : (
        <ListaDeListas listas={listas} className="mt-2" />
      )}
      <NovaLista filtros={FILTROS_DA_SECAO[secao]} className="mt-4 w-full" />
    </aside>
  );
}

export function ListaDeListas({
  listas,
  className = "",
}: {
  listas: ResumoLista[];
  className?: string;
}) {
  return (
    <ul className={`divide-y divide-linha ${className}`}>
      {listas.map((lista) => (
        <li key={lista.id}>
          <MiniaturaDaLista lista={lista} />
        </li>
      ))}
    </ul>
  );
}
