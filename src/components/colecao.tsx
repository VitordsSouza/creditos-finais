"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { removerExemplos } from "@/app/acoes";
import type { ItemDaColecao, ResumoLista } from "@/db/consultas";
import { formatarNota, NOME_TIPO, resumoDaSecao, type Secao } from "@/lib/dominio";
import { mudarEndereco } from "@/lib/endereco";
import { decadasDe, FAIXAS_DE_NOTA, GRUPOS, guardarOrdem, ORDENS, type Ordem } from "@/lib/filtros";
import { BarraDaColecao, limparFiltros } from "./barra-da-colecao";
import { Botao } from "./botao";
import { Cabecalho } from "./cabecalho";
import { Capa, CapaEscolhivel } from "./capa";
import { Ficha } from "./ficha";
import { FormularioItem } from "./formulario-item";
import { PrimeiroUso } from "./primeiro-uso";
import { Nota } from "./selo";

export function Colecao({
  secao,
  titulo,
  itens,
  listas,
  ordemInicial,
  painel,
}: {
  secao: Secao;
  titulo: string;
  itens: ItemDaColecao[];
  listas: ResumoLista[];
  /** A última escolhida nesta página. */
  ordemInicial: Ordem;
  painel: React.ReactNode;
}) {
  const endereco = useSearchParams();
  const escolhido = Number(endereco.get("item")) || null;
  const [ordem, setOrdem] = useState(ordemInicial);
  const [aberto, setAberto] = useState<ItemDaColecao | null>(null);
  const [ocupado, iniciar] = useTransition();

  // Um item recém-adicionado pode chegar à tela um instante depois de ser escolhido.
  const presente = itens.some((i) => i.id === escolhido);
  useEffect(() => {
    if (!presente) return;
    // Quem chega por um link vê a capa; em tela estreita, ela rola para cima da gaveta da ficha.
    document
      .querySelector(`[data-item="${escolhido}"]`)
      ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [escolhido, presente]);

  // Um valor que não existe no endereço vale como nenhum filtro.
  const decadas = decadasDe(itens);
  const grupo = GRUPOS[secao].find((g) => g.valor === endereco.get("tipo"));
  const faixa = FAIXAS_DE_NOTA.find((f) => f.valor === endereco.get("nota"));
  const decada = decadas.find((d) => d.valor === endereco.get("decada"));
  const ligados = [grupo, faixa, decada].flatMap((f) => f?.nome ?? []);

  const semGrupo = itens.filter((i) => (!faixa || faixa.passa(i)) && (!decada || decada.passa(i)));
  const visiveis = semGrupo.filter((i) => !grupo || grupo.passa(i)).sort(ORDENS[ordem].comparar);
  // Em jogos, os completados 100% vêm antes dos outros, qualquer que seja a ordem.
  const cem = visiveis.filter((i) => i.completou100);
  const outros = visiveis.filter((i) => !i.completou100);
  const marcado = visiveis.find((i) => i.id === escolhido);
  // No computador a ficha nunca fica vazia: sem escolha, mostra o primeiro da grade.
  const naFicha = marcado ?? (secao === "jogos" ? [...cem, ...outros] : visiveis)[0];
  const exemplos = itens.filter((i) => i.exemplo).length;

  const grade = (lista: ItemDaColecao[]) => (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
      {lista.map((item) => (
        <li key={item.id}>
          <button
            type="button"
            data-item={item.id}
            aria-pressed={marcado?.id === item.id}
            aria-label={`${item.titulo}, nota ${formatarNota(item.nota)}${item.completou100 ? ", completado 100%" : ""}`}
            onClick={() => mudarEndereco({ item: item.id })}
            className="group block size-full scroll-mt-barra rounded-cartao text-left max-lg:scroll-mb-gaveta"
          >
            <CapaEscolhivel
              className="h-full cartao"
              escolhida={marcado ? marcado.id === item.id : naFicha?.id === item.id && "computador"}
            >
              <Capa item={item} comSelo />
              <span className="block p-3">
                <Nota nota={item.nota} />
                <span className="mt-1 block font-semibold break-words">{item.titulo}</span>
                <span className="block text-detalhe text-suave">
                  {/* Na página de jogos, dizer que é um jogo seria repetir. */}
                  {[secao !== "jogos" && NOME_TIPO[item.tipo].um, item.ano]
                    .filter(Boolean)
                    .join(", ")}
                </span>
              </span>
            </CapaEscolhivel>
          </button>
        </li>
      ))}
    </ul>
  );

  if (itens.length === 0) {
    return (
      <>
        <Cabecalho titulo={titulo}>{resumoDaSecao(secao, itens)}</Cabecalho>
        <main className="pagina pt-6 pb-12">
          <PrimeiroUso secao={secao} />
          {listas.length > 0 && <div className="max-w-prose pt-12">{painel}</div>}
        </main>
      </>
    );
  }

  return (
    <>
      <Cabecalho titulo={titulo}>{resumoDaSecao(secao, itens)}</Cabecalho>

      <div className="pagina grid gap-12 pt-3 pb-12 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <main>
          <BarraDaColecao
            secao={secao}
            grupos={[
              { valor: "", nome: "Tudo", total: semGrupo.length },
              ...GRUPOS[secao].map((g) => ({ ...g, total: semGrupo.filter(g.passa).length })),
            ]}
            grupo={grupo?.valor ?? ""}
            faixas={FAIXAS_DE_NOTA}
            faixa={faixa?.valor ?? ""}
            decadas={decadas}
            decada={decada?.valor ?? ""}
            ordem={ordem}
            aoOrdenar={(nova) => {
              setOrdem(nova);
              guardarOrdem(secao, nova);
            }}
            resultado={
              (faixa || decada) && visiveis.length > 0
                ? `${visiveis.length} de ${itens.length}`
                : null
            }
          />

          {visiveis.length === 0 ? (
            <div className="max-w-prose py-6">
              <h2 className="titulo text-subtitulo text-realce">Nada com esses filtros</h2>
              <p className="mt-2 text-suave">
                Nenhum item combina com: {ligados.join(", ").toLowerCase()}.
              </p>
              <Botao onClick={() => limparFiltros(secao)} className="mt-4">
                Limpar filtros
              </Botao>
            </div>
          ) : secao === "jogos" && !grupo ? (
            <>
              {(cem.length > 0 || ligados.length === 0) && (
                <section aria-labelledby="titulo-cem" className="mb-8">
                  <h2 id="titulo-cem" className="mt-3 mb-4 titulo text-subtitulo text-realce">
                    Completados 100%
                  </h2>
                  {cem.length > 0 ? (
                    grade(cem)
                  ) : (
                    <p className="text-suave">
                      Nenhum ainda. Marque “Completei 100% deste jogo” ao adicionar ou editar.
                    </p>
                  )}
                </section>
              )}
              {outros.length > 0 && (
                <section aria-labelledby="titulo-outros" className="border-t border-linha pt-6">
                  <h2 id="titulo-outros" className="mb-4 titulo text-subtitulo text-realce">
                    Outros jogos
                  </h2>
                  {grade(outros)}
                </section>
              )}
            </>
          ) : (
            <div className="pt-3">{grade(visiveis)}</div>
          )}

          {exemplos > 0 && (
            <Botao
              variante="apoio"
              disabled={ocupado}
              onClick={() => iniciar(() => removerExemplos(secao))}
              className="mt-8"
            >
              Remover exemplos ({exemplos})
            </Botao>
          )}
        </main>
        <div className="grid content-start gap-12 lg:block lg:space-y-12 lg:pt-3">
          {painel}
          {naFicha && (
            <Ficha
              key={naFicha.id}
              item={naFicha}
              listas={listas}
              aberta={Boolean(marcado)}
              aoEditar={() => setAberto(naFicha)}
              aoFechar={() => mudarEndereco({ item: null })}
            />
          )}
        </div>
      </div>

      {aberto && (
        <FormularioItem
          key={aberto.id}
          secao={secao}
          item={aberto}
          colecao={itens}
          tipoInicial={aberto.tipo}
          aoAbrir={(item) => {
            mudarEndereco({ item: item.id });
            setAberto(item);
          }}
          aoFechar={() => setAberto(null)}
        />
      )}
    </>
  );
}
