"use client";

import { useState, useTransition } from "react";
import { darNota } from "@/app/acoes";
import type { Item } from "@/db/schema";
import { enderecoDoItem, formatarNota } from "@/lib/dominio";
import { Aviso } from "./aviso";
import { Botao, BotaoLink, BotaoNota } from "./botao";
import { Capa } from "./capa";

const ESCALA = Array.from({ length: 11 }, (_, i) => i);

/** Pergunta a nota de um item que ainda não tem. Sem nenhum nessa situação, não aparece. */
export function DarNota({ semNota }: { semNota: Item[] }) {
  // Depois da nota o item sai de "semNota", mas fica na tela para a pessoa ver e poder corrigir.
  const [dado, setDado] = useState<{ item: Item; nota: number }>();
  const [erro, setErro] = useState<string>();
  const [, iniciar] = useTransition();

  const item = dado?.item ?? semNota[0];
  if (!item) return null;
  const outros = semNota.filter((i) => i.id !== item.id).length;

  function escolher(nota: number) {
    const antes = dado;
    setDado({ item, nota });
    setErro(undefined);
    iniciar(async () => {
      try {
        const resultado = await darNota(item.id, nota);
        if (!resultado.erro) return;
        setErro(resultado.erro);
      } catch {
        setErro("A nota não foi salva. Confira se o servidor do app está rodando.");
      }
      setDado(antes);
    });
  }

  return (
    // Sempre no claro: o fundo é areia nos dois modos.
    <section
      aria-labelledby="titulo-dar-nota"
      data-modo="claro"
      className="mt-12 bg-destaque text-sobre-destaque"
    >
      <div className="pagina grid grid-cols-[6rem_minmax(0,1fr)] items-center gap-x-4 gap-y-4 py-8 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-x-8">
        <div className="rounded-canto ring-1 ring-texto/30 sm:row-span-2">
          <Capa key={item.id} item={item} />
        </div>
        <div className="sm:self-end">
          <h2 id="titulo-dar-nota" className="titulo text-titulo text-balance sm:text-faixa">
            Que nota você dá para {item.titulo}?
          </h2>
          <p role="status" className="mt-2">
            {dado
              ? `Nota ${formatarNota(dado.nota)} guardada. Para ajustar os décimos, abra a ficha.`
              : outros === 0
                ? "É o único da coleção que ainda está sem nota."
                : `${outros + 1} títulos da coleção ainda estão sem nota.`}
          </p>
        </div>
        <div className="max-sm:col-span-full sm:self-start">
          <div
            role="group"
            aria-label="Nota de 0 a 10"
            className="grid max-w-3xl grid-cols-6 gap-2 sm:grid-cols-11"
          >
            {ESCALA.map((valor) => (
              <BotaoNota
                key={valor}
                valor={valor}
                nota={dado?.nota ?? null}
                onClick={() => escolher(valor)}
              />
            ))}
          </div>
          {dado && (
            <div className="mt-4 flex flex-wrap gap-3">
              <BotaoLink href={enderecoDoItem(item)}>Abrir a ficha</BotaoLink>
              {outros > 0 && <Botao onClick={() => setDado(undefined)}>Dar nota ao próximo</Botao>}
            </div>
          )}
          {erro && <Aviso className="mt-4 font-semibold">{erro}</Aviso>}
        </div>
      </div>
    </section>
  );
}
