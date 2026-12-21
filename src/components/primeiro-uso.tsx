"use client";

import { useTransition } from "react";
import { adicionarExemplos } from "@/app/acoes";
import { TIPOS, TIPOS_DA_SECAO, type Secao } from "@/lib/dominio";
import { EXEMPLOS } from "@/lib/exemplos";
import { pedirAdicionar } from "@/lib/pedido-de-adicionar";
import { Botao, BotaoLink } from "./botao";
import { Capa } from "./capa";
import { OfertaDoCatalogo } from "./catalogo";

const TEXTO = {
  tudo: {
    titulo: "Guarde o primeiro filme, série ou jogo",
    adicionar: "Adicionar o primeiro",
  },
  filmesESeries: {
    titulo: "Guarde o primeiro filme ou série que você terminou",
    adicionar: "Adicionar o primeiro",
  },
  jogos: { titulo: "Dê nota ao primeiro jogo que você jogou", adicionar: "Adicionar jogo" },
};

/** Três exemplos ilustrados: um de cada tipo ou, em uma página, só do que é dela. */
function capasDe(secao?: Secao) {
  if (!secao) return TIPOS.map((tipo) => EXEMPLOS.find((e) => e.tipo === tipo)!);
  return EXEMPLOS.filter((e) => TIPOS_DA_SECAO[secao].includes(e.tipo)).slice(0, 3);
}

const LEQUE = ["-rotate-6 translate-y-3", "z-1", "rotate-6 translate-y-3"];

/** No lugar dos itens, enquanto não há nenhum. Sem "secao", fala da coleção inteira. */
export function PrimeiroUso({ secao }: { secao?: Secao }) {
  const [ocupado, iniciar] = useTransition();
  const { titulo, adicionar } = TEXTO[secao ?? "tudo"];
  return (
    <div className="grid items-center gap-12 py-6 lg:grid-cols-2">
      <div className="max-w-prose">
        <h2 className="titulo text-titulo text-realce">{titulo}</h2>
        <p className="mt-2 text-suave">
          Dê uma nota de 0 a 10 e, quando quiser, compare com os outros em uma tier list.
        </p>
        <div className="mt-6 mb-3 flex flex-wrap gap-2">
          <Botao variante="principal" onClick={() => pedirAdicionar()}>
            {adicionar}
          </Botao>
          {secao === "jogos" && <BotaoLink href="/jogos/steam">Trazer da Steam</BotaoLink>}
          <Botao disabled={ocupado} onClick={() => iniciar(() => adicionarExemplos(secao))}>
            Ver com exemplos
          </Botao>
        </div>
        <p className="mb-6 text-detalhe text-suave">
          Os exemplos saem todos de uma vez, pelo botão “Remover exemplos” de cada página.
        </p>
        {secao !== "jogos" && (
          <OfertaDoCatalogo enquantoIsso="Você pode usar o app enquanto isso." />
        )}
      </div>
      <div aria-hidden className="flex justify-center py-4">
        {capasDe(secao).map((exemplo, i) => (
          <div key={exemplo.titulo} className={`-mx-3 w-28 shrink-0 sm:w-40 xl:w-48 ${LEQUE[i]}`}>
            <Capa item={{ ...exemplo, capaUrl: null }} />
          </div>
        ))}
      </div>
    </div>
  );
}
