import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Quadro } from "@/components/quadro";
import { buscarLista } from "@/db/consultas";

export const metadata: Metadata = { title: "Tier list" };

export default function PaginaLista({ params }: PageProps<"/tier-lists/[id]">) {
  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <Suspense fallback={<p className="text-suave">Carregando a tier list…</p>}>
        <Conteudo params={params} />
      </Suspense>
    </main>
  );
}

async function Conteudo({ params }: Pick<PageProps<"/tier-lists/[id]">, "params">) {
  const dados = await buscarLista(Number((await params).id));
  if (!dados) notFound();

  // Se a coleção mudou desde a última visita, a chave nova remonta o quadro com os dados atuais.
  const chave = JSON.stringify([dados.lista.id, dados.posicoes, dados.itens]);
  return <Quadro key={chave} {...dados} />;
}
