import type { Metadata } from "next";
import { Suspense } from "react";
import { Cabecalho } from "@/components/cabecalho";
import { CartaoDaLista } from "@/components/cartao-da-lista";
import { NovaLista } from "@/components/nova-lista";
import { buscarItens, buscarListas } from "@/db/consultas";
import { FILTROS } from "@/lib/dominio";

export const metadata: Metadata = { title: "Tier lists" };

export default function TierLists() {
  return (
    <Suspense fallback={<Cabecalho titulo="Tier lists">Carregando…</Cabecalho>}>
      <Conteudo />
    </Suspense>
  );
}

async function Conteudo() {
  const [itens, listas] = await Promise.all([buscarItens(), buscarListas()]);
  return (
    <>
      <Cabecalho titulo="Tier lists">
        {listas.length === 0
          ? "Nenhuma lista criada"
          : listas.length === 1
            ? "1 lista, do S ao F"
            : `${listas.length} listas, do S ao F`}
      </Cabecalho>
      <main className="pagina pt-4 pb-12">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <p className="text-suave">
            Compare itens entre si, do S ao F. A posição aqui não muda as notas.
          </p>
          <NovaLista filtros={FILTROS} />
        </div>
        <ul className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {listas.map((lista) => (
            <li key={lista.id}>
              <CartaoDaLista lista={lista} itens={itens} />
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
