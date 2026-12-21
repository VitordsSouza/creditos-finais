import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Ficha } from "@/components/ficha";
import { buscarItens, buscarListas } from "@/db/consultas";
import { passaNoFiltro } from "@/lib/dominio";

export const metadata: Metadata = { title: "Ficha" };

export default function PaginaItem({ params }: PageProps<"/item/[id]">) {
  return (
    <Suspense fallback={<p className="pagina pt-8 text-suave">Carregando a ficha…</p>}>
      <Conteudo params={params} />
    </Suspense>
  );
}

async function Conteudo({ params }: Pick<PageProps<"/item/[id]">, "params">) {
  const id = Number((await params).id);
  const [todos, todas] = await Promise.all([buscarItens(), buscarListas()]);
  const item = todos.find((i) => i.id === id);
  if (!item) notFound();
  return (
    <Ficha
      item={item}
      colecao={todos}
      listas={todas.filter((l) => passaNoFiltro(item, l.filtro))}
    />
  );
}
