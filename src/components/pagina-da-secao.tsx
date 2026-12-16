import { Suspense } from "react";
import { buscarItens, buscarListas } from "@/db/consultas";
import { FILTROS_DA_SECAO, TIPOS_DA_SECAO, type Secao } from "@/lib/dominio";
import { Cabecalho } from "./cabecalho";
import { Colecao } from "./colecao";
import { PainelListas } from "./painel-listas";

const TITULO: Record<Secao, string> = { filmesESeries: "Filmes e séries", jogos: "Meus jogos" };

/** Filmes e séries ou Jogos: a mesma página, cada uma só com o que é seu. */
export function PaginaDaSecao({ secao }: { secao: Secao }) {
  return (
    <Suspense fallback={<Cabecalho titulo={TITULO[secao]}>Carregando…</Cabecalho>}>
      <Conteudo secao={secao} />
    </Suspense>
  );
}

async function Conteudo({ secao }: { secao: Secao }) {
  const [todos, todas] = await Promise.all([buscarItens(), buscarListas()]);
  const itens = todos.filter((i) => TIPOS_DA_SECAO[secao].includes(i.tipo));
  const listas = todas.filter((l) => FILTROS_DA_SECAO[secao].includes(l.filtro));
  return (
    <Colecao
      secao={secao}
      titulo={TITULO[secao]}
      itens={itens}
      listas={listas}
      painel={<PainelListas secao={secao} listas={listas} />}
    />
  );
}
