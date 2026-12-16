"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { criarLista } from "@/app/acoes";
import type { ResumoLista } from "@/db/consultas";
import { COR_TIER, FILTROS, NOME_FILTRO, TIERS, type Tipo } from "@/lib/dominio";
import { Janela } from "./janela";

export function PainelListas({ listas }: { listas: ResumoLista[] }) {
  const [criando, setCriando] = useState(false);

  return (
    <aside id="tier-lists" aria-labelledby="titulo-listas" className="scroll-mt-24">
      <h2 id="titulo-listas" className="titulo text-lg">
        Tier lists
      </h2>
      {listas.length === 0 ? (
        <p className="mt-2 text-suave">
          Compare itens entre si, do S ao F. A posição aqui não muda as notas.
        </p>
      ) : (
        <ul className="mt-2 divide-y divide-linha">
          {listas.map((lista) => (
            <li key={lista.id}>
              <MiniaturaLista lista={lista} />
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        onClick={() => setCriando(true)}
        className="botao mt-4 w-full border border-suave hover:bg-superficie"
      >
        Nova tier list
      </button>
      {criando && <NovaLista aoFechar={() => setCriando(false)} />}
    </aside>
  );
}

// As mesmas cores das capas sem imagem.
const COR_TIPO: Record<Tipo, string> = {
  filme: "bg-destaque",
  serie: "bg-secundaria",
  jogo: "bg-texto",
};

/** O quadro em miniatura: cada bloquinho é um item, na cor do seu tipo. */
function MiniaturaLista({ lista }: { lista: ResumoLista }) {
  const feitos = TIERS.reduce((soma, t) => soma + lista.porTier[t].length, 0);

  return (
    <Link href={`/tier-lists/${lista.id}`} className="group flex items-center gap-4 py-4">
      <span aria-hidden className="grid w-28 shrink-0 gap-px overflow-hidden rounded-[2px]">
        {TIERS.map((t) => (
          <span key={t} className="flex h-3.5 bg-superficie">
            <span className="w-4 shrink-0" style={{ background: COR_TIER[t] }} />
            <span className="flex items-center gap-px overflow-hidden px-0.5">
              {lista.porTier[t].map((i) => (
                <span
                  key={i.id}
                  className={`h-2.5 w-2 shrink-0 ring-1 ring-texto/40 ring-inset ${COR_TIPO[i.tipo]}`}
                />
              ))}
            </span>
          </span>
        ))}
      </span>
      <span className="min-w-0">
        <span className="block leading-snug font-bold break-words underline-offset-4 group-hover:underline">
          {lista.nome}
        </span>
        <span className="mt-0.5 block text-[0.8125rem] text-suave">
          {feitos} de {lista.total} classificados
        </span>
      </span>
    </Link>
  );
}

function NovaLista({ aoFechar }: { aoFechar: () => void }) {
  const [erro, setErro] = useState<string>();
  const [salvando, iniciar] = useTransition();

  return (
    <Janela titulo="Nova tier list" aoFechar={aoFechar}>
      <form
        className="grid gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          const dados = new FormData(e.currentTarget);
          iniciar(async () => {
            // Quando dá certo, a ação redireciona para a lista criada.
            const resultado = await criarLista(dados);
            if (resultado?.erro) setErro(resultado.erro);
            else aoFechar();
          });
        }}
      >
        <label className="grid gap-1.5 font-semibold">
          Nome
          <input
            name="nome"
            required
            data-foco
            autoComplete="off"
            placeholder="Jogos que fiz 100%"
            className="campo font-normal"
          />
        </label>
        <label className="grid gap-1.5 font-semibold">
          O que entra
          <select name="filtro" className="campo font-normal">
            {FILTROS.map((f) => (
              <option key={f} value={f}>
                {NOME_FILTRO[f]}
              </option>
            ))}
          </select>
        </label>
        {erro && (
          <p role="alert" className="rounded border-2 border-texto px-3 py-2 font-semibold">
            {erro}
          </p>
        )}
        <button
          type="submit"
          disabled={salvando}
          className="botao justify-self-start bg-secundaria text-sobre-secundaria"
        >
          Criar tier list
        </button>
      </form>
    </Janela>
  );
}
