import { Suspense } from "react";
import { CartaoDaLista } from "@/components/cartao-da-lista";
import { ColecaoEmFileira } from "@/components/colecao-em-fileira";
import { DarNota } from "@/components/dar-nota";
import { Destaque } from "@/components/destaque";
import { NovaLista } from "@/components/nova-lista";
import { PrimeiroUso } from "@/components/primeiro-uso";
import { Trilho } from "@/components/trilho";
import { buscarItens, buscarListas } from "@/db/consultas";
import { FILTROS } from "@/lib/dominio";

const DESTAQUES = 10;

export default function Inicio() {
  return (
    <main className="pb-12">
      <h1 className="sr-only">Início</h1>
      <Suspense fallback={<p className="pagina pt-8 text-suave">Carregando…</p>}>
        <Conteudo />
      </Suspense>
    </main>
  );
}

async function Conteudo() {
  const [itens, listas] = await Promise.all([buscarItens(), buscarListas()]);
  const melhores = itens
    .filter((i) => i.nota !== null)
    .sort((a, b) => b.nota! - a.nota!)
    .slice(0, DESTAQUES);

  return (
    <>
      {melhores.length > 0 && <Destaque itens={melhores} />}
      {itens.length === 0 && (
        <div className="pagina pt-8">
          <PrimeiroUso />
        </div>
      )}

      <section aria-labelledby="titulo-listas" className="pagina pt-12">
        <h2 id="titulo-listas" className="titulo text-titulo text-realce">
          Suas tier lists
        </h2>
        <p className="mt-1 mb-4 text-suave">
          Compare itens entre si, do melhor ao pior. A posição aqui não muda as notas.
        </p>
        <Trilho nome="Suas tier lists">
          {listas.map((lista) => (
            <li key={lista.id} className="w-72 sm:w-96">
              <CartaoDaLista lista={lista} itens={itens} />
            </li>
          ))}
          <li className="w-72 sm:w-96">
            <NovaLista variante="espaco" filtros={FILTROS} />
          </li>
        </Trilho>
      </section>

      <DarNota semNota={itens.filter((i) => i.nota === null)} />
      {itens.length > 0 && <ColecaoEmFileira itens={itens} />}
    </>
  );
}
