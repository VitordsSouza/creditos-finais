"use client";

import { useState, useTransition } from "react";
import { adicionarExemplos, removerExemplos } from "@/app/acoes";
import type { ItemDaColecao, ResumoLista } from "@/db/consultas";
import type { Item } from "@/db/schema";
import {
  formatarNota,
  NOME_TIPO,
  resumoDaSecao,
  TIPOS_DA_SECAO,
  type Secao,
  type Tipo,
} from "@/lib/dominio";
import { Botao, Filtro } from "./botao";
import { Selecao } from "./campo";
import { Capa, CapaEscolhivel } from "./capa";
import { Faixa } from "./faixa";
import { Ficha } from "./ficha";
import { FormularioItem } from "./formulario-item";
import { Selo100 } from "./selo";

type Ordem = "recentes" | "nota" | "titulo";

const COMPARAR: Record<Ordem, (a: Item, b: Item) => number> = {
  recentes: (a, b) => b.id - a.id,
  nota: (a, b) => (b.nota ?? -1) - (a.nota ?? -1) || a.titulo.localeCompare(b.titulo, "pt-BR"),
  titulo: (a, b) => a.titulo.localeCompare(b.titulo, "pt-BR"),
};

const TEXTO: Record<Secao, { adicionar: string; vazia: string; convite: string }> = {
  filmesESeries: {
    adicionar: "Adicionar",
    vazia: "Nenhum filme ou série ainda",
    convite: "Adicione o primeiro filme ou a primeira série.",
  },
  jogos: {
    adicionar: "Adicionar jogo",
    vazia: "Nenhum jogo ainda",
    convite: "Adicione o primeiro jogo.",
  },
};

export function Colecao({
  secao,
  titulo,
  itens,
  listas,
  painel,
}: {
  secao: Secao;
  titulo: string;
  itens: ItemDaColecao[];
  listas: ResumoLista[];
  painel: React.ReactNode;
}) {
  const [filtro, setFiltro] = useState<Tipo | "tudo">("tudo");
  const [ordem, setOrdem] = useState<Ordem>("recentes");
  const [escolhido, setEscolhido] = useState<number | null>(null);
  const [aberto, setAberto] = useState<ItemDaColecao | "novo" | null>(null);
  const [ocupado, iniciar] = useTransition();

  const opcoes = [
    { valor: "tudo" as const, nome: "Tudo", total: itens.length },
    ...TIPOS_DA_SECAO[secao].map((t) => ({
      valor: t,
      nome: NOME_TIPO[t].varios,
      total: itens.filter((i) => i.tipo === t).length,
    })),
  ];
  const visiveis = itens
    .filter((i) => filtro === "tudo" || i.tipo === filtro)
    .sort(COMPARAR[ordem]);
  // Em jogos, os completados 100% vêm antes dos outros, qualquer que seja a ordem.
  const cem = visiveis.filter((i) => i.completou100);
  const outros = visiveis.filter((i) => !i.completou100);
  const marcado = visiveis.find((i) => i.id === escolhido);
  // No computador a ficha nunca fica vazia: sem escolha, mostra o primeiro da grade.
  const naFicha = marcado ?? (secao === "jogos" ? [...cem, ...outros] : visiveis)[0];
  const exemplos = itens.filter((i) => i.exemplo).length;

  const grade = (lista: ItemDaColecao[]) => (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
      {lista.map((item) => (
        <li key={item.id}>
          <button
            type="button"
            aria-pressed={marcado?.id === item.id}
            aria-label={`${item.titulo}, nota ${formatarNota(item.nota)}${item.completou100 ? ", completado 100%" : ""}`}
            onClick={(e) => {
              setEscolhido(item.id);
              // No celular a ficha sobe por baixo: a capa escolhida rola para cima dela.
              e.currentTarget.scrollIntoView({ block: "nearest", behavior: "smooth" });
            }}
            className="group block w-full scroll-mt-topo text-left max-lg:scroll-mb-gaveta"
          >
            <CapaEscolhivel
              escolhida={marcado ? marcado.id === item.id : naFicha?.id === item.id && "computador"}
            >
              <Capa item={item} />
              {item.completou100 && (
                <span className="absolute -right-2 -bottom-2 z-1">
                  <Selo100 />
                </span>
              )}
            </CapaEscolhivel>
            {item.capaUrl && <span className="mt-2 line-clamp-2 font-semibold">{item.titulo}</span>}
            <span className="titulo mt-2 block text-subtitulo tabular-nums">
              {formatarNota(item.nota)}
            </span>
            <span className="block text-detalhe text-suave">
              {/* Na página de jogos, dizer que é um jogo seria repetir. */}
              {[secao !== "jogos" && NOME_TIPO[item.tipo].um, item.ano].filter(Boolean).join(", ")}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <Faixa titulo={titulo}>{resumoDaSecao(secao, itens)}</Faixa>

      <div className="pagina grid gap-12 py-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <main>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            {secao === "jogos" ? (
              itens.length > 0 && <h2 className="titulo text-subtitulo">Completados 100%</h2>
            ) : (
              <div role="group" aria-label="Filtrar por tipo" className="flex gap-4 sm:gap-6">
                {opcoes.map((o) => (
                  <Filtro
                    key={o.valor}
                    nome={o.nome}
                    total={o.total}
                    ligado={filtro === o.valor}
                    onClick={() => setFiltro(o.valor)}
                  />
                ))}
              </div>
            )}
            <div className="ml-auto flex flex-wrap items-center gap-3">
              <div>
                <Selecao
                  aria-label="Ordenar por"
                  value={ordem}
                  onChange={(e) => setOrdem(e.target.value as Ordem)}
                >
                  <option value="recentes">Adicionados por último</option>
                  <option value="nota">Maior nota</option>
                  <option value="titulo">Título</option>
                </Selecao>
              </div>
              <Botao variante="principal" onClick={() => setAberto("novo")}>
                {TEXTO[secao].adicionar}
              </Botao>
            </div>
          </div>

          {itens.length === 0 ? (
            <div className="max-w-prose py-6">
              <h2 className="titulo text-titulo">{TEXTO[secao].vazia}</h2>
              <p className="mt-2 text-suave">
                {TEXTO[secao].convite} Para ver a página cheia, carregue alguns exemplos e remova
                todos depois com um clique.
              </p>
              <Botao
                disabled={ocupado}
                onClick={() => iniciar(() => adicionarExemplos(secao))}
                className="mt-4"
              >
                Carregar exemplos
              </Botao>
            </div>
          ) : secao === "jogos" ? (
            <>
              {cem.length > 0 ? (
                grade(cem)
              ) : (
                <p className="text-suave">
                  Nenhum ainda. Marque “Completei 100% deste jogo” ao adicionar ou editar.
                </p>
              )}
              {outros.length > 0 && (
                <section
                  aria-labelledby="titulo-outros"
                  className="mt-8 border-t border-linha pt-6"
                >
                  <h2 id="titulo-outros" className="mb-4 titulo text-subtitulo">
                    Outros jogos
                  </h2>
                  {grade(outros)}
                </section>
              )}
            </>
          ) : visiveis.length === 0 ? (
            <p className="py-6 text-suave">
              Nada em {filtro !== "tudo" && NOME_TIPO[filtro].varios.toLowerCase()} por enquanto.
            </p>
          ) : (
            grade(visiveis)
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
        <div className="grid content-start gap-12 lg:block lg:space-y-12">
          {painel}
          {naFicha && (
            <Ficha
              key={naFicha.id}
              item={naFicha}
              listas={listas}
              aberta={Boolean(marcado)}
              aoEditar={() => setAberto(naFicha)}
              aoFechar={() => setEscolhido(null)}
            />
          )}
        </div>
      </div>

      {aberto && (
        <FormularioItem
          secao={secao}
          key={aberto === "novo" ? "novo" : aberto.id}
          item={aberto === "novo" ? null : aberto}
          colecao={itens}
          aoAbrir={(item) => {
            setEscolhido(item.id);
            setAberto(item);
          }}
          tipoInicial={filtro === "tudo" ? TIPOS_DA_SECAO[secao][0] : filtro}
          aoFechar={() => setAberto(null)}
        />
      )}
    </>
  );
}
