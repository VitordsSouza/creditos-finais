"use client";

import { pedirCatalogo, useCatalogo } from "@/lib/catalogo-na-tela";
import { Botao } from "./botao";

const TAMANHO = "770 MB";

function Andamento({ porcento }: { porcento: number }) {
  return (
    <div className="grid gap-2">
      <p>{porcento < 99 ? `Baixando o catálogo: ${porcento}%` : "Organizando o catálogo…"}</p>
      <progress
        aria-label="Download do catálogo"
        max={100}
        value={porcento}
        className="andamento w-full"
      />
    </div>
  );
}

/** Na janela de adicionar, enquanto não há onde procurar filmes e séries. */
export function OfertaDoCatalogo() {
  const catalogo = useCatalogo();
  if (!catalogo?.semBusca) return null;
  const { porcento, erro } = catalogo;
  return (
    <section
      aria-label="Catálogo de filmes e séries"
      className="grid gap-3 rounded-canto bg-elevada p-3"
    >
      {porcento === null ? (
        <>
          <p>
            {erro ??
              `Para o app achar título e ano sozinho, baixe o catálogo de filmes e séries do IMDb. São ${TAMANHO}, uma vez só, em alguns minutos.`}
          </p>
          <div>
            <Botao onClick={pedirCatalogo}>{erro ? "Tentar de novo" : "Baixar catálogo"}</Botao>
          </div>
        </>
      ) : (
        <>
          <Andamento porcento={porcento} />
          <p className="text-detalhe text-suave">
            Você pode preencher à mão ou fechar esta janela: o download continua.
          </p>
        </>
      )}
    </section>
  );
}

/** No rodapé: de quando são os dados, e como trazer os lançamentos. */
export function SituacaoDoCatalogo() {
  const catalogo = useCatalogo();
  if (!catalogo) return <div className="min-h-11" />;
  const { pronto, porcento, erro } = catalogo;
  if (porcento !== null) {
    return (
      <div className="w-full max-w-prose">
        <Andamento porcento={porcento} />
      </div>
    );
  }
  return (
    <div className="flex min-h-11 flex-wrap items-center gap-x-4">
      <p>
        {erro ??
          (pronto
            ? `Catálogo de ${new Date(pronto.quando).toLocaleDateString("pt-BR")}, com ${pronto.total.toLocaleString("pt-BR")} filmes e séries.`
            : "O catálogo de filmes e séries ainda não foi baixado.")}
      </p>
      <Botao variante="apoio" onClick={pedirCatalogo}>
        {erro ? "Tentar de novo" : `${pronto ? "Atualizar" : "Baixar"} (${TAMANHO})`}
      </Botao>
    </div>
  );
}
