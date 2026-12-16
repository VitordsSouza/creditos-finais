"use client";

import { useTransition } from "react";
import { adicionarExemplos } from "@/app/acoes";
import type { Secao } from "@/lib/dominio";
import { Botao } from "./botao";

const TEXTO = {
  tudo: {
    titulo: "Sua coleção está vazia",
    convite: "Use “Adicionar”, no topo, para guardar o primeiro filme, série ou jogo.",
  },
  filmesESeries: {
    titulo: "Nenhum filme ou série ainda",
    convite: "Use “Adicionar”, no topo, para guardar o primeiro.",
  },
  jogos: {
    titulo: "Nenhum jogo ainda",
    convite: "Use “Adicionar”, no topo, para guardar o primeiro.",
  },
};

/** No lugar dos itens, enquanto não há nenhum. Sem "secao", fala da coleção inteira. */
export function PrimeiroUso({ secao }: { secao?: Secao }) {
  const [ocupado, iniciar] = useTransition();
  const { titulo, convite } = TEXTO[secao ?? "tudo"];
  return (
    <div className="max-w-prose py-6">
      <h2 className="titulo text-titulo">{titulo}</h2>
      <p className="mt-2 text-suave">
        {convite} Para ver a página cheia, carregue alguns exemplos. Eles saem todos de uma vez,
        pelo botão “Remover exemplos” de cada página.
      </p>
      <Botao
        disabled={ocupado}
        onClick={() => iniciar(() => adicionarExemplos(secao))}
        className="mt-4"
      >
        Carregar exemplos
      </Botao>
    </div>
  );
}
