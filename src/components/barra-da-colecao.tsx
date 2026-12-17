"use client";

import type { Secao } from "@/lib/dominio";
import { mudarEndereco, SEM_FILTROS } from "@/lib/endereco";
import { ORDENS, type Ordem } from "@/lib/filtros";
import { Botao, Filtro } from "./botao";
import { Selecao } from "./campo";

type Opcao = { valor: string; nome: string };

const idDosFiltros = (secao: Secao) => `filtros-${secao}`;

/** Quem pede some da tela junto com os filtros: o foco vai para "Tudo". */
export function limparFiltros(secao: Secao) {
  document.getElementById(idDosFiltros(secao))?.querySelector("button")?.focus();
  mudarEndereco(SEM_FILTROS);
}

/** Filtros e ordem. No computador, ficam à vista enquanto a página rola. */
export function BarraDaColecao({
  secao,
  grupos,
  grupo,
  faixas,
  faixa,
  decadas,
  decada,
  ordem,
  aoOrdenar,
  resultado,
}: {
  secao: Secao;
  /** O valor vazio é "Tudo". */
  grupos: (Opcao & { total: number })[];
  grupo: string;
  faixas: readonly Opcao[];
  faixa: string;
  decadas: readonly Opcao[];
  decada: string;
  ordem: Ordem;
  aoOrdenar: (ordem: Ordem) => void;
  /** Quantos sobraram, quando há filtro de nota ou de lançamento. */
  resultado: string | null;
}) {
  return (
    <div className="z-10 bg-fundo py-3 lg:sticky lg:top-[calc(4rem+1px)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          id={idDosFiltros(secao)}
          role="group"
          aria-label={secao === "jogos" ? "Filtrar jogos" : "Filtrar por tipo"}
          className="flex flex-wrap gap-2"
        >
          {grupos.map((g) => (
            <Filtro
              key={g.valor}
              nome={g.nome}
              total={g.total}
              ligado={g.valor === grupo}
              onClick={() => mudarEndereco({ tipo: g.valor || null })}
            />
          ))}
        </div>
        <div className="flex flex-wrap gap-2 max-sm:w-full max-sm:*:grow">
          <div>
            <Selecao
              aria-label="Filtrar por nota"
              ligada={faixa !== ""}
              value={faixa}
              onChange={(e) => mudarEndereco({ nota: e.target.value || null })}
            >
              <option value="">Qualquer nota</option>
              {faixas.map((f) => (
                <option key={f.valor} value={f.valor}>
                  {f.nome}
                </option>
              ))}
            </Selecao>
          </div>
          <div>
            <Selecao
              aria-label="Filtrar por lançamento"
              ligada={decada !== ""}
              value={decada}
              onChange={(e) => mudarEndereco({ decada: e.target.value || null })}
            >
              <option value="">Qualquer ano</option>
              {decadas.map((d) => (
                <option key={d.valor} value={d.valor}>
                  {d.nome}
                </option>
              ))}
            </Selecao>
          </div>
          <div>
            <Selecao
              aria-label="Ordenar por"
              value={ordem}
              onChange={(e) => aoOrdenar(e.target.value as Ordem)}
            >
              {Object.entries(ORDENS).map(([valor, { nome }]) => (
                <option key={valor} value={valor}>
                  {nome}
                </option>
              ))}
            </Selecao>
          </div>
        </div>
      </div>
      <div className="flex items-center gap-4">
        <p role="status">{resultado}</p>
        {resultado && (
          <Botao variante="apoio" onClick={() => limparFiltros(secao)}>
            Limpar filtros
          </Botao>
        )}
      </div>
    </div>
  );
}
