"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { removerExemplos } from "@/app/acoes";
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
import { Cabecalho } from "./cabecalho";
import { Selecao } from "./campo";
import { Capa, CapaEscolhivel } from "./capa";
import { Ficha } from "./ficha";
import { FormularioItem } from "./formulario-item";
import { PrimeiroUso } from "./primeiro-uso";
import { Nota } from "./selo";

type Ordem = "recentes" | "nota" | "titulo";

const COMPARAR: Record<Ordem, (a: Item, b: Item) => number> = {
  recentes: (a, b) => b.id - a.id,
  nota: (a, b) => (b.nota ?? -1) - (a.nota ?? -1) || a.titulo.localeCompare(b.titulo, "pt-BR"),
  titulo: (a, b) => a.titulo.localeCompare(b.titulo, "pt-BR"),
};

/** O filtro e a ficha aberta ficam no endereço: dá para voltar a eles e chegar por um link. */
function mudarEndereco(nome: "tipo" | "item", valor: string | number | null) {
  const busca = new URLSearchParams(window.location.search);
  if (valor === null) busca.delete(nome);
  else busca.set(nome, String(valor));
  window.history.replaceState(null, "", busca.size ? `?${busca}` : window.location.pathname);
}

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
  const endereco = useSearchParams();
  const filtro: Tipo | "tudo" =
    TIPOS_DA_SECAO[secao].find((t) => t === endereco.get("tipo")) ?? "tudo";
  const escolhido = Number(endereco.get("item")) || null;
  const [ordem, setOrdem] = useState<Ordem>("recentes");
  const [aberto, setAberto] = useState<ItemDaColecao | null>(null);
  const [ocupado, iniciar] = useTransition();

  useEffect(() => {
    if (escolhido === null) return;
    // Quem chega por um link vê a capa; em tela estreita, ela rola para cima da gaveta da ficha.
    document
      .querySelector(`[data-item="${escolhido}"]`)
      ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [escolhido]);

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
    <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
      {lista.map((item) => (
        <li key={item.id}>
          <button
            type="button"
            data-item={item.id}
            aria-pressed={marcado?.id === item.id}
            aria-label={`${item.titulo}, nota ${formatarNota(item.nota)}${item.completou100 ? ", completado 100%" : ""}`}
            onClick={() => mudarEndereco("item", item.id)}
            className="group block size-full scroll-mt-topo rounded-cartao text-left max-lg:scroll-mb-gaveta"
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

  return (
    <>
      <Cabecalho titulo={titulo}>{resumoDaSecao(secao, itens)}</Cabecalho>

      <div className="pagina grid gap-12 pt-6 pb-12 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <main>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            {secao === "jogos" ? (
              itens.length > 0 && (
                <h2 className="titulo text-subtitulo text-realce">Completados 100%</h2>
              )
            ) : (
              <div role="group" aria-label="Filtrar por tipo" className="flex flex-wrap gap-2">
                {opcoes.map((o) => (
                  <Filtro
                    key={o.valor}
                    nome={o.nome}
                    total={o.total}
                    ligado={filtro === o.valor}
                    onClick={() => mudarEndereco("tipo", o.valor === "tudo" ? null : o.valor)}
                  />
                ))}
              </div>
            )}
            <div className="ml-auto">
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
          </div>

          {itens.length === 0 ? (
            <PrimeiroUso secao={secao} />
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
                  <h2 id="titulo-outros" className="mb-4 titulo text-subtitulo text-realce">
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
              aoFechar={() => mudarEndereco("item", null)}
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
            mudarEndereco("item", item.id);
            setAberto(item);
          }}
          aoFechar={() => setAberto(null)}
        />
      )}
    </>
  );
}
