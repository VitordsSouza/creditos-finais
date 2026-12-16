"use client";

import { useState } from "react";
import type { Item } from "@/db/schema";
import { enderecoDoItem, NOME_TIPO } from "@/lib/dominio";
import { BotaoLink, Seta } from "./botao";
import { Capa, Fundo } from "./capa";
import { Nota } from "./selo";

/** As maiores notas da coleção, uma de cada vez em tamanho grande, com as próximas ao lado. */
export function Destaque({ itens }: { itens: Item[] }) {
  // Guarda o item, e não a posição: uma nota nova muda a ordem sem trocar o que está na tela.
  const [escolhido, setEscolhido] = useState<number>();
  const atual = Math.max(
    0,
    itens.findIndex((i) => i.id === escolhido),
  );
  const item = itens[atual];
  const andar = (passo: number) =>
    setEscolhido(itens[(atual + passo + itens.length) % itens.length].id);
  const proximos = [1, 2, 3]
    .filter((n) => n < itens.length)
    .map((n) => itens[(atual + n) % itens.length]);

  return (
    <div
      className={`pagina grid gap-6 pt-6 ${proximos.length ? "lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]" : ""}`}
    >
      {/* Sempre no escuro: o texto fica sobre a imagem. */}
      <section
        aria-label="Destaque"
        data-modo="escuro"
        className={`relative overflow-hidden rounded-cartao bg-fundo text-texto sombreada max-sm:aspect-4/5 sm:aspect-16/10 ${proximos.length ? "lg:aspect-auto lg:min-h-120" : "lg:aspect-5/2"}`}
      >
        <Fundo key={item.id} item={item} />
        <div className="absolute inset-x-4 bottom-4 z-1 flex items-end gap-4 sm:inset-x-6 sm:bottom-6 sm:gap-6">
          <div className="w-24 shrink-0 rounded-canto ring-1 ring-texto/30 sm:w-32 xl:w-40">
            <Capa key={item.id} item={item} />
          </div>
          <div className="min-w-0" aria-live="polite">
            <h2 className="titulo text-titulo text-balance break-words sm:text-faixa">
              {item.titulo}
            </h2>
            <p className="mt-1">
              {NOME_TIPO[item.tipo].um}
              {item.ano && ` de ${item.ano}`}
              {item.completou100 && ", completado 100%"}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2">
              <Nota nota={item.nota} grande />
              <BotaoLink href={enderecoDoItem(item)}>Ver ficha</BotaoLink>
            </div>
          </div>
        </div>
        {proximos.length > 0 && (
          <>
            <Seta
              lado="antes"
              aria-label="Destaque anterior"
              className="top-1/4"
              onClick={() => andar(-1)}
            />
            <Seta
              lado="depois"
              aria-label="Próximo destaque"
              className="top-1/4"
              onClick={() => andar(1)}
            />
          </>
        )}
      </section>

      {proximos.length > 0 && (
        <section aria-labelledby="titulo-a-seguir" className="flex flex-col cartao p-4">
          <h2 id="titulo-a-seguir" className="titulo text-subtitulo text-realce">
            A seguir nas suas maiores notas
          </h2>
          <ul className="mt-3 grid flex-1 content-around gap-2 max-lg:grid-cols-3">
            {proximos.map((i) => (
              <li key={i.id}>
                <button
                  type="button"
                  onClick={() => setEscolhido(i.id)}
                  className="flex w-full gap-4 rounded-canto p-2 text-left transition-colors max-lg:flex-col max-lg:gap-2 lg:items-center sobre:bg-elevada apertado:bg-linha"
                >
                  <span aria-hidden className="block w-20 shrink-0 max-lg:w-full">
                    <Capa item={i} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-entrada font-semibold break-words">{i.titulo}</span>
                    <span className="mb-1 block text-detalhe text-suave">
                      {NOME_TIPO[i.tipo].um}
                      {i.ano && ` de ${i.ano}`}
                    </span>
                    <Nota nota={i.nota} />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
