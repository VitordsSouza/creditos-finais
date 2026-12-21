"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore, useTransition } from "react";
import { darNota } from "@/app/acoes";
import type { ItemDaColecao } from "@/db/consultas";
import type { Item } from "@/db/schema";
import { ENDERECO_DA_SECAO, enderecoDoItem, formatarNota, secaoDoTipo } from "@/lib/dominio";
import { Aviso } from "./aviso";
import { Botao, BotaoNota } from "./botao";
import { FormularioItem } from "./formulario-item";

const NOME_DA_SECAO = { filmesESeries: "Filmes e séries", jogos: "Jogos" };
const ESCALA = Array.from({ length: 11 }, (_, i) => i);
const nadaMuda = () => () => {};

/** A coleção de onde a pessoa veio, guardada ao abrir a ficha. */
export function guardarVolta() {
  sessionStorage.setItem("volta", window.location.pathname + window.location.search);
}

/** Volta para a coleção com os mesmos filtros, e com a capa deste item à vista. */
export function Voltar({ item }: { item: Item }) {
  const secao = ENDERECO_DA_SECAO[secaoDoTipo(item.tipo)];
  const href = useSyncExternalStore(
    nadaMuda,
    () => {
      const volta = new URL(sessionStorage.getItem("volta") ?? secao, window.location.origin);
      // Quem veio de outra página, como o início, volta para a seção do item.
      const endereco = volta.pathname === secao ? volta : new URL(secao, window.location.origin);
      endereco.searchParams.set("item", String(item.id));
      return endereco.pathname + endereco.search;
    },
    () => secao,
  );

  return (
    <Link
      href={href}
      aria-label={`Voltar para ${NOME_DA_SECAO[secaoDoTipo(item.tipo)]}`}
      className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
    >
      <span aria-hidden>←&nbsp;</span>
      {NOME_DA_SECAO[secaoDoTipo(item.tipo)]}
    </Link>
  );
}

export function EditarItem({ item, colecao }: { item: ItemDaColecao; colecao: ItemDaColecao[] }) {
  const router = useRouter();
  const [aberto, setAberto] = useState<ItemDaColecao | null>(null);
  return (
    <>
      <Botao variante="principal" onClick={() => setAberto(item)}>
        Editar
      </Botao>
      {aberto && (
        <FormularioItem
          key={aberto.id}
          secao={secaoDoTipo(aberto.tipo)}
          item={aberto}
          colecao={colecao}
          tipoInicial={aberto.tipo}
          aoAbrir={setAberto}
          aoFechar={() => {
            setAberto(null);
            // O formulário pode ter trocado para um item repetido: a ficha passa a ser a dele.
            if (aberto.id !== item.id) router.push(enderecoDoItem(aberto));
          }}
          aoExcluir={() => router.replace(ENDERECO_DA_SECAO[secaoDoTipo(aberto.tipo)])}
        />
      )}
    </>
  );
}

/** A escala da tela inicial, para quem ainda não deu nota. Os décimos ficam em Editar. */
export function NotaRapida({ item }: { item: Item }) {
  // Depois da nota, a escala fica na tela para a pessoa ver e poder corrigir.
  const [dada, setDada] = useState<number | null>(null);
  const [erro, setErro] = useState<string>();
  const [, iniciar] = useTransition();
  if (item.nota !== null && dada === null) return null;

  function escolher(nota: number) {
    const antes = dada;
    setDada(nota);
    setErro(undefined);
    iniciar(async () => {
      try {
        const resultado = await darNota(item.id, nota);
        if (!resultado.erro) return;
        setErro(resultado.erro);
      } catch {
        setErro("A nota não foi salva. Confira se o servidor do app está rodando.");
      }
      setDada(antes);
    });
  }

  return (
    <section aria-labelledby="titulo-nota-rapida">
      <h2 id="titulo-nota-rapida" className="titulo text-subtitulo text-realce">
        Que nota você dá?
      </h2>
      <div
        role="group"
        aria-label="Nota de 0 a 10"
        className="mt-3 grid grid-cols-6 gap-2 sm:grid-cols-11"
      >
        {ESCALA.map((valor) => (
          <BotaoNota key={valor} valor={valor} nota={dada} onClick={() => escolher(valor)} />
        ))}
      </div>
      <p role="status" className="mt-2 text-detalhe text-suave">
        {dada === null
          ? "Os décimos ficam em Editar."
          : `Nota ${formatarNota(dada)} guardada. Os décimos ficam em Editar.`}
      </p>
      {erro && <Aviso className="mt-4 font-semibold">{erro}</Aviso>}
    </section>
  );
}
