import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { buscarItens } from "@/db/consultas";
import { Adicionar } from "./adicionar";
import { Botao } from "./botao";
import { BotaoModo } from "./botao-modo";
import { BuscaNaColecao } from "./busca-na-colecao";
import { CampoDeBusca } from "./campo";
import { Navegacao } from "./navegacao";

export function Topo() {
  return (
    <header className="z-20 border-b border-linha bg-fundo lg:sticky lg:top-0">
      <div className="pagina flex min-h-16 flex-wrap items-center gap-x-4 gap-y-2 max-lg:py-2">
        <Link
          href="/"
          className="titulo rounded-canto bg-destaque px-3 py-2 text-entrada whitespace-nowrap text-sobre-destaque"
        >
          Créditos Finais
        </Link>
        <div className="min-w-0 flex-1 max-lg:order-last max-lg:basis-full">
          <Suspense
            fallback={
              <CampoDeBusca
                disabled
                aria-label="Buscar na coleção"
                placeholder="Buscar na sua coleção"
              />
            }
          >
            <BuscaComItens />
          </Suspense>
        </div>
        <nav aria-label="Principal" className="flex flex-wrap items-center gap-1 max-sm:order-2">
          <Navegacao />
          <BotaoModo />
        </nav>
        <div className="max-lg:ml-auto">
          <Suspense fallback={<Botao variante="principal">Adicionar</Botao>}>
            <AdicionarComItens />
          </Suspense>
        </div>
      </div>
    </header>
  );
}

/** Com o banco quebrado, quem explica o problema é a página. O topo continua de pé. */
async function itensOuNada() {
  await connection();
  return buscarItens().catch(() => []);
}

async function BuscaComItens() {
  return <BuscaNaColecao itens={await itensOuNada()} />;
}

async function AdicionarComItens() {
  return <Adicionar itens={await itensOuNada()} />;
}
