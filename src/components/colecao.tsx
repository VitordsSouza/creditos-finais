"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { removerExemplos } from "@/app/acoes";
import type { ItemDaColecao, ResumoLista } from "@/db/consultas";
import { enderecoDoItem, formatarNota, NOME_TIPO, resumoDaSecao, type Secao } from "@/lib/dominio";
import { decadasDe, FAIXAS_DE_NOTA, GRUPOS, guardarOrdem, ORDENS, type Ordem } from "@/lib/filtros";
import { BarraDaColecao, limparFiltros } from "./barra-da-colecao";
import { Botao, BotaoLink } from "./botao";
import { Cabecalho } from "./cabecalho";
import { Capa, CapaEscolhivel } from "./capa";
import { guardarVolta } from "./ficha-acoes";
import { PrimeiroUso } from "./primeiro-uso";
import { Nota } from "./selo";
import { Trilho } from "./trilho";

const nomeCompleto = (item: ItemDaColecao) =>
  `${item.titulo}, nota ${formatarNota(item.nota)}${item.completou100 ? ", platinado" : ""}`;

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
  const [ocupado, iniciar] = useTransition();

  // Um item recém-adicionado pode chegar à tela um instante depois de ser escolhido.
  const presente = itens.some((i) => i.id === escolhido);
  useEffect(() => {
    if (!presente) return;
    // Quem volta da ficha, ou acabou de adicionar, encontra a capa à vista e com o foco.
    const capa = document.querySelector<HTMLElement>(`[data-item="${escolhido}"]`);
    capa?.focus({ preventScroll: true });
    capa?.scrollIntoView({ block: "center" });
  }, [escolhido, presente]);

  // Um valor que não existe no endereço vale como nenhum filtro.
  const decadas = decadasDe(itens);
  const grupo = GRUPOS[secao].find((g) => g.valor === endereco.get("tipo"));
  const faixa = FAIXAS_DE_NOTA.find((f) => f.valor === endereco.get("nota"));
  const decada = decadas.find((d) => d.valor === endereco.get("decada"));
  const ligados = [grupo, faixa, decada].flatMap((f) => f?.nome ?? []);

  const semGrupo = itens.filter((i) => (!faixa || faixa.passa(i)) && (!decada || decada.passa(i)));
  const visiveis = semGrupo.filter((i) => !grupo || grupo.passa(i)).sort(ORDENS[ordem].comparar);
  const platinados = visiveis.filter((i) => i.completou100);
  const exemplos = itens.filter((i) => i.exemplo).length;

  const grade = (lista: ItemDaColecao[]) => (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
      {lista.map((item) => (
        <li key={item.id}>
          <Link
            href={enderecoDoItem(item)}
            data-item={item.id}
            aria-label={nomeCompleto(item)}
            onClick={guardarVolta}
            className="group block size-full scroll-mt-barra rounded-cartao text-left"
          >
            <CapaEscolhivel className="h-full cartao" escolhida={false}>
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
          </Link>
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

      <div className="pagina grid grid-cols-[minmax(0,1fr)] gap-12 pt-3 pb-12 lg:grid-cols-[minmax(0,1fr)_20rem]">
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
          ) : secao === "jogos" && ligados.length === 0 ? (
            <>
              <section aria-labelledby="titulo-platinados" className="mb-8">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4">
                  <h2 id="titulo-platinados" className="titulo text-subtitulo text-realce">
                    Platinados
                    {platinados.length > 0 && (
                      <span className="font-normal text-suave"> · {platinados.length}</span>
                    )}
                  </h2>
                  <BotaoLink href="/jogos/steam">Trazer da Steam</BotaoLink>
                </div>
                {platinados.length > 0 ? (
                  <Trilho nome="Platinados">
                    {platinados.map((item) => (
                      <li key={item.id} className="w-32 sm:w-40">
                        <Link
                          href={enderecoDoItem(item)}
                          aria-label={nomeCompleto(item)}
                          onClick={guardarVolta}
                          className="group block rounded-canto"
                        >
                          <CapaEscolhivel escolhida={false}>
                            <Capa item={item} comSelo />
                          </CapaEscolhivel>
                          <span className="mt-2 block">
                            <Nota nota={item.nota} />
                          </span>
                        </Link>
                      </li>
                    ))}
                  </Trilho>
                ) : (
                  <p className="text-suave">
                    Nenhum ainda. Marque “Platinei este jogo” ao adicionar ou editar, ou traga da
                    Steam.
                  </p>
                )}
              </section>
              <section aria-labelledby="titulo-todos" className="border-t border-linha pt-6">
                <h2 id="titulo-todos" className="mb-4 titulo text-subtitulo text-realce">
                  Todos os jogos
                </h2>
                {grade(visiveis)}
              </section>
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
        <div className="lg:pt-3">{painel}</div>
      </div>
    </>
  );
}
