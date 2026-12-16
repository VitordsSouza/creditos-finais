import { Suspense } from "react";
import { Colecao } from "@/components/colecao";
import { Faixa } from "@/components/faixa";
import { PainelListas } from "@/components/painel-listas";
import { buscarItens, buscarListas } from "@/db/consultas";

export default function Inicio() {
  return (
    <Suspense fallback={<Faixa>Carregando…</Faixa>}>
      <Conteudo />
    </Suspense>
  );
}

async function Conteudo() {
  const [itens, listas] = await Promise.all([buscarItens(), buscarListas()]);
  return <Colecao itens={itens} listas={listas} painel={<PainelListas listas={listas} />} />;
}
