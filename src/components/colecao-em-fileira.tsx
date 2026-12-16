"use client";

import { useState } from "react";
import type { Item } from "@/db/schema";
import { enderecoDoItem, NOME_TIPO, TIPOS } from "@/lib/dominio";
import { BotaoLink, Filtro } from "./botao";
import { Capa } from "./capa";
import { Nota } from "./selo";
import { Trilho } from "./trilho";

const MAXIMO = 20;

const FILTROS: { nome: string; passa: (i: Item) => boolean }[] = [
  { nome: "Tudo", passa: () => true },
  ...TIPOS.map((t) => ({ nome: NOME_TIPO[t].varios, passa: (i: Item) => i.tipo === t })),
  { nome: "Completados 100%", passa: (i) => i.completou100 },
  { nome: "Nota 9 ou mais", passa: (i) => (i.nota ?? 0) >= 9 },
];

/** A coleção na tela inicial: os mais recentes de cada filtro. A lista inteira fica nas páginas. */
export function ColecaoEmFileira({ itens }: { itens: Item[] }) {
  const [filtro, setFiltro] = useState(FILTROS[0].nome);
  const opcoes = FILTROS.map((f) => ({ nome: f.nome, itens: itens.filter(f.passa) })).filter(
    (f) => f.itens.length > 0,
  );
  const atual = opcoes.find((f) => f.nome === filtro) ?? opcoes[0];

  return (
    <section aria-labelledby="titulo-colecao" className="pagina pt-12">
      <h2 id="titulo-colecao" className="titulo text-titulo text-realce">
        Sua coleção
      </h2>
      <div role="group" aria-label="Filtrar a coleção" className="mt-4 mb-4 flex flex-wrap gap-2">
        {opcoes.map((f) => (
          <Filtro
            key={f.nome}
            nome={f.nome}
            total={f.itens.length}
            ligado={f === atual}
            onClick={() => setFiltro(f.nome)}
          />
        ))}
      </div>
      <Trilho key={atual.nome} nome="Sua coleção">
        {atual.itens.slice(0, MAXIMO).map((item) => (
          <li key={item.id} className="relative flex w-40 flex-col cartao sm:w-48">
            <Capa item={item} comSelo />
            <div className="flex-1 px-3 pt-3">
              <Nota nota={item.nota} />
              <h3 className="mt-1 text-entrada font-semibold break-words">{item.titulo}</h3>
              <p className="text-detalhe text-suave">
                {NOME_TIPO[item.tipo].um}
                {item.ano && ` de ${item.ano}`}
              </p>
            </div>
            {/* O link cobre o cartão inteiro, então dá para clicar em qualquer lugar dele. */}
            <BotaoLink
              href={enderecoDoItem(item)}
              aria-label={
                item.nota === null ? `Dar nota para ${item.titulo}` : `Ver ficha de ${item.titulo}`
              }
              className="m-3 after:absolute after:inset-0"
            >
              {item.nota === null ? "Dar nota" : "Ver ficha"}
            </BotaoLink>
          </li>
        ))}
      </Trilho>
      {atual.itens.length > MAXIMO && (
        <p className="mt-3 text-detalhe text-suave">
          Os {MAXIMO} mais recentes de {atual.itens.length}. As páginas Filmes e séries e Jogos têm
          todos.
        </p>
      )}
    </section>
  );
}
