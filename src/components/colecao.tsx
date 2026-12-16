"use client";

import { useState, useTransition } from "react";
import { adicionarExemplos, removerExemplos } from "@/app/acoes";
import type { ItemDaColecao, ResumoLista } from "@/db/consultas";
import type { Item } from "@/db/schema";
import { formatarNota, NOME_TIPO, TIPOS, type Tipo } from "@/lib/dominio";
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
      <Faixa>{itens.length === 1 ? "1 item guardado" : `${itens.length} itens guardados`}</Faixa>

      <div className="pagina grid gap-12 py-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <main>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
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
            <div className="flex flex-wrap items-center gap-3">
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
                Adicionar item
              </Botao>
            </div>
          </div>

          {itens.length === 0 ? (
            <div className="max-w-prose py-6">
              <h2 className="titulo text-titulo">Sua coleção está vazia</h2>
              <p className="mt-2 text-suave">
                Adicione o primeiro filme, série ou jogo. Para ver como fica cheia, carregue alguns
                exemplos e remova todos depois com um clique.
              </p>
              <Botao
                disabled={ocupado}
                onClick={() => iniciar(() => adicionarExemplos())}
                className="mt-4"
              >
                Carregar exemplos
              </Botao>
            </div>
          ) : visiveis.length === 0 ? (
            <p className="py-6 text-suave">
              Nada em {filtro !== "tudo" && NOME_TIPO[filtro].varios.toLowerCase()} por enquanto.
            </p>
          ) : (
            <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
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
                    className="group block w-full scroll-mt-topo text-left max-lg:scroll-mb-gaveta"
                  >
                    <CapaEscolhivel
                      escolhida={
                        marcado ? marcado.id === item.id : naFicha?.id === item.id && "computador"
                      }
                    >
                      <Capa item={item} />
                      {item.completou100 && (
                        <span className="absolute -right-2 -bottom-2 z-1">
                          <Selo100 />
                        </span>
                      )}
                    </CapaEscolhivel>
                    {item.capaUrl && (
                      <span className="mt-2 line-clamp-2 font-semibold">{item.titulo}</span>
                    )}
                    <span className="titulo mt-2 block text-subtitulo tabular-nums">
                      {formatarNota(item.nota)}
                    </span>
                    <span className="block text-detalhe text-suave">
                      {NOME_TIPO[item.tipo].um}
                      {item.ano && `, ${item.ano}`}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {exemplos > 0 && (
            <Botao
              variante="apoio"
              disabled={ocupado}
              onClick={() => iniciar(() => removerExemplos())}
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
