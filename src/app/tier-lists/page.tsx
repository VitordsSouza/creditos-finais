import type { Metadata } from "next";
import { Suspense } from "react";
import { Faixa } from "@/components/faixa";
import { NovaLista } from "@/components/nova-lista";
import { ListaDeListas } from "@/components/painel-listas";
import { buscarListas } from "@/db/consultas";
import { FILTROS } from "@/lib/dominio";

export const metadata: Metadata = { title: "Tier lists" };

export default function TierLists() {
  return (
    <Suspense fallback={<Faixa titulo="Tier lists">Carregando…</Faixa>}>
      <Conteudo />
    </Suspense>
  );
}

async function Conteudo() {
  const listas = await buscarListas();
  return (
    <>
      <Faixa titulo="Tier lists">
        {listas.length === 0
          ? "Nenhuma lista criada"
          : listas.length === 1
            ? "1 lista, do S ao F"
            : `${listas.length} listas, do S ao F`}
      </Faixa>
      <main className="pagina py-8">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <p className="text-suave">
            Compare itens entre si, do S ao F. A posição aqui não muda as notas.
          </p>
          <NovaLista principal filtros={FILTROS} />
        </div>
        {listas.length > 0 && <ListaDeListas listas={listas} className="border-t border-linha" />}
      </main>
    </>
  );
}
