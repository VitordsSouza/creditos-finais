import Link from "next/link";
import type { ResumoLista } from "@/db/consultas";
import { COR_DA_CATEGORIA, type Tipo } from "@/lib/dominio";

// As mesmas cores das capas sem imagem.
const COR_TIPO: Record<Tipo, string> = {
  filme: "bg-destaque",
  serie: "bg-secundaria",
  jogo: "bg-texto",
};

/** O quadro em miniatura: cada bloquinho é um item, na cor do seu tipo. */
export function MiniaturaDaLista({
  lista,
  "data-estado": estado,
}: {
  lista: ResumoLista;
  "data-estado"?: string;
}) {
  const feitos = Object.values(lista.porTier).flat().length;

  return (
    <Link
      href={`/tier-lists/${lista.id}`}
      data-estado={estado}
      className="group flex items-center gap-4 py-4"
    >
      <span aria-hidden className="grid w-28 shrink-0 gap-px overflow-hidden rounded-canto">
        {lista.categorias.map(({ codigo }, i) => (
          <span key={codigo} className="flex h-3.5 bg-elevada">
            <span className="w-4 shrink-0" style={{ background: COR_DA_CATEGORIA[i] }} />
            <span className="flex items-center gap-px overflow-hidden px-px">
              {lista.porTier[codigo].map((item) => (
                <span
                  key={item.id}
                  className={`h-2.5 w-2 shrink-0 ring-1 ring-texto/40 ring-inset ${COR_TIPO[item.tipo]}`}
                />
              ))}
            </span>
          </span>
        ))}
      </span>
      <span className="min-w-0">
        <span className="block font-semibold break-words underline-offset-4 group-sobre:underline group-apertado:decoration-2">
          {lista.nome}
        </span>
        <span className="block text-detalhe text-suave">
          {feitos} de {lista.total} classificados
        </span>
      </span>
    </Link>
  );
}
