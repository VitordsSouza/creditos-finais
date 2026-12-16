"use client";

import { useState, useTransition } from "react";
import { adicionarExemplos, removerExemplos } from "@/app/acoes";
import type { ItemDaColecao, ResumoLista } from "@/db/consultas";
import type { Item } from "@/db/schema";
import { formatarNota, NOME_TIPO, TIPOS, type Tipo } from "@/lib/dominio";
import { Capa, Selo100 } from "./capa";
import { Ficha } from "./ficha";
import { FormularioItem } from "./formulario-item";

type Ordem = "recentes" | "nota" | "titulo";

const COMPARAR: Record<Ordem, (a: Item, b: Item) => number> = {
  recentes: (a, b) => b.id - a.id,
  nota: (a, b) => (b.nota ?? -1) - (a.nota ?? -1) || a.titulo.localeCompare(b.titulo, "pt-BR"),
  titulo: (a, b) => a.titulo.localeCompare(b.titulo, "pt-BR"),
};

export function Colecao({
  itens,
  listas,
  painel,
}: {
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
    ...TIPOS.map((t) => ({
      valor: t,
      nome: NOME_TIPO[t].varios,
      total: itens.filter((i) => i.tipo === t).length,
    })),
  ];
  const visiveis = itens
    .filter((i) => filtro === "tudo" || i.tipo === filtro)
    .sort(COMPARAR[ordem]);
  const marcado = visiveis.find((i) => i.id === escolhido);
  // No computador a ficha nunca fica vazia: sem escolha, mostra o primeiro da grade.
  const naFicha = marcado ?? visiveis[0];
  const exemplos = itens.filter((i) => i.exemplo).length;

  return (
    <>
      <div className="relative overflow-hidden bg-destaque text-sobre-destaque">
        <FaixasRetro />
        <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-13">
          <h1 className="titulo text-[1.75rem] leading-tight">Minha coleção</h1>
          <p className="mt-1">
            {itens.length === 1 ? "1 item guardado" : `${itens.length} itens guardados`}
          </p>
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl gap-x-12 gap-y-12 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <main>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <div role="group" aria-label="Filtrar por tipo" className="flex gap-4 sm:gap-5">
              {opcoes.map((o) => (
                <button
                  key={o.valor}
                  type="button"
                  aria-pressed={filtro === o.valor}
                  onClick={() => setFiltro(o.valor)}
                  className="min-h-11 border-b-2 border-transparent font-semibold text-suave hover:text-texto aria-pressed:border-secundaria aria-pressed:text-texto"
                >
                  {o.nome} <span className="font-normal tabular-nums">{o.total}</span>
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <select
                aria-label="Ordenar por"
                value={ordem}
                onChange={(e) => setOrdem(e.target.value as Ordem)}
                className="min-h-11 rounded-[2px] border border-suave bg-fundo px-3 text-sm"
              >
                <option value="recentes">Adicionados por último</option>
                <option value="nota">Maior nota</option>
                <option value="titulo">Título</option>
              </select>
              <button
                type="button"
                onClick={() => setAberto("novo")}
                className="botao bg-secundaria text-sobre-secundaria outline-texto"
              >
                Adicionar item
              </button>
            </div>
          </div>

          {itens.length === 0 ? (
            <div className="max-w-prose py-6">
              <h2 className="titulo text-xl">Sua coleção está vazia</h2>
              <p className="mt-2 text-suave">
                Adicione o primeiro filme, série ou jogo. Para ver como fica cheia, carregue alguns
                exemplos e remova todos depois com um clique.
              </p>
              <button
                type="button"
                disabled={ocupado}
                onClick={() => iniciar(() => adicionarExemplos())}
                className="botao mt-4 border border-suave"
              >
                Carregar exemplos
              </button>
            </div>
          ) : visiveis.length === 0 ? (
            <p className="py-6 text-suave">
              Nada em {filtro !== "tudo" && NOME_TIPO[filtro].varios.toLowerCase()} por enquanto.
            </p>
          ) : (
            <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-5 md:grid-cols-4 xl:grid-cols-5">
              {visiveis.map((item) => (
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
                    className="group block w-full scroll-mt-24 text-left max-lg:scroll-mb-[22rem]"
                  >
                    <span
                      className={`relative block rounded-[2px] ring-offset-3 ring-offset-fundo transition-transform duration-150 group-hover:-translate-y-1 ${
                        marcado?.id === item.id
                          ? "ring-2 ring-texto"
                          : naFicha?.id === item.id
                            ? "lg:ring-2 lg:ring-texto"
                            : ""
                      }`}
                    >
                      <Capa item={item} />
                      {item.completou100 && (
                        <span className="absolute -right-2 -bottom-2 z-1">
                          <Selo100 />
                        </span>
                      )}
                    </span>
                    {item.capaUrl && (
                      <span className="mt-2 line-clamp-2 text-sm leading-tight font-semibold">
                        {item.titulo}
                      </span>
                    )}
                    <span className="titulo mt-2 block text-lg leading-none tabular-nums">
                      {formatarNota(item.nota)}
                    </span>
                    <span className="mt-1 block text-[0.8125rem] text-suave">
                      {NOME_TIPO[item.tipo].um}
                      {item.ano && `, ${item.ano}`}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {exemplos > 0 && (
            <button
              type="button"
              disabled={ocupado}
              onClick={() => iniciar(() => removerExemplos())}
              className="mt-8 min-h-11 text-sm text-suave underline underline-offset-4 hover:text-texto"
            >
              Remover exemplos ({exemplos})
            </button>
          )}
        </main>
        <div className="grid content-start gap-10 lg:block lg:space-y-10">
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
          key={aberto === "novo" ? "novo" : aberto.id}
          item={aberto === "novo" ? null : aberto}
          colecao={itens}
          aoAbrir={(item) => {
            setEscolhido(item.id);
            setAberto(item);
          }}
          tipoInicial={filtro === "tudo" ? "filme" : filtro}
          aoFechar={() => setAberto(null)}
        />
      )}
    </>
  );
}

/** Faixas em curva, como nas embalagens de fita virgem dos anos 70. */
function FaixasRetro() {
  const cores = ["var(--secundaria)", "var(--papel)", "var(--escura)", "var(--secundaria)"];
  return (
    <svg
      aria-hidden
      viewBox="0 0 900 120"
      preserveAspectRatio="xMinYMid slice"
      className="absolute inset-y-0 left-[62%] h-full w-[900px] sm:left-[58%]"
    >
      {cores.map((cor, i) => (
        <path
          key={cor + i}
          d={`M${14 + i * 13} -2V26A${72 - i * 13} ${72 - i * 13} 0 0 0 86 ${98 - i * 13}H902`}
          fill="none"
          stroke={cor}
          strokeWidth={13}
        />
      ))}
    </svg>
  );
}
