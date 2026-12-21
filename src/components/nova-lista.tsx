"use client";

import { useState, useTransition } from "react";
import { criarLista, editarLista } from "@/app/acoes";
import type { Lista } from "@/db/schema";
import { FILTROS, NOME_FILTRO, type Filtro, type Posicoes } from "@/lib/dominio";
import { Aviso } from "./aviso";
import { Botao, type Visual } from "./botao";
import { Entrada, focarCampo, primeiroErro, Selecao, type ErroDeCampo } from "./campo";
import { CampoCategorias, type Linha } from "./campo-categorias";
import { Janela } from "./janela";

/** O botão "Nova tier list" e a janela que ele abre. O primeiro filtro já vem escolhido. */
export function NovaLista({
  filtros,
  variante,
  className,
}: Visual & {
  filtros: readonly Filtro[];
  className?: string;
}) {
  const [aberta, setAberta] = useState(false);

  return (
    <>
      <Botao variante={variante} onClick={() => setAberta(true)} className={className}>
        Nova tier list
      </Botao>
      {aberta && <JanelaDaLista filtros={filtros} aoFechar={() => setAberta(false)} />}
    </>
  );
}

/** A mesma janela, já preenchida, para mudar nome, o que entra e as categorias. */
export function EditarLista({ lista, posicoes }: { lista: Lista; posicoes: Posicoes }) {
  const [aberta, setAberta] = useState(false);
  return (
    <>
      <Botao onClick={() => setAberta(true)}>Editar lista</Botao>
      {aberta && (
        <JanelaDaLista
          filtros={FILTROS}
          lista={lista}
          posicoes={posicoes}
          aoFechar={() => setAberta(false)}
        />
      )}
    </>
  );
}

function JanelaDaLista({
  filtros,
  lista,
  posicoes = {},
  aoFechar,
}: {
  filtros: readonly Filtro[];
  lista?: Lista;
  /** Quantos itens cada categoria tem agora, para avisar ao remover uma. */
  posicoes?: Posicoes;
  aoFechar: () => void;
}) {
  const [erro, setErro] = useState<ErroDeCampo>();
  const [linhas, setLinhas] = useState<Linha[]>(
    () => lista?.categorias.map((c) => ({ ...c, chave: c.codigo })) ?? [],
  );
  const [salvando, iniciar] = useTransition();

  return (
    <Janela titulo={lista ? "Editar lista" : "Nova tier list"} aoFechar={aoFechar}>
      <form
        noValidate
        onChange={(e) => {
          if (e.target.name === erro?.campo) setErro(undefined);
        }}
        className="grid gap-6"
        onSubmit={(e) => {
          e.preventDefault();
          const formulario = e.currentTarget;
          const recusado = primeiroErro(formulario);
          setErro(recusado);
          if (recusado) return focarCampo(formulario, recusado.campo);
          const dados = new FormData(formulario);
          iniciar(async () => {
            try {
              // Ao criar, quando dá certo, a ação redireciona para a lista nova.
              const resultado = await (lista
                ? editarLista(
                    lista.id,
                    dados,
                    linhas.map(({ codigo, nome }) => ({ codigo, nome })),
                  )
                : criarLista(dados));
              if (resultado?.erro) setErro({ campo: resultado.campo, texto: resultado.erro });
              else aoFechar();
            } catch {
              // O que foi escrito continua nos campos.
              setErro({
                texto: `A lista não foi ${lista ? "salva" : "criada"}. Confira se o servidor do app está rodando e tente de novo.`,
              });
            }
          });
        }}
      >
        <Entrada
          rotulo="Nome"
          erro={erro?.campo === "nome" ? erro.texto : undefined}
          name="nome"
          required
          data-erro="Dê um nome para a lista."
          data-foco
          autoComplete="off"
          defaultValue={lista?.nome}
          placeholder={filtros[0] === "filme" ? "Filmes da década" : "Jogos que platinei"}
        />
        <Selecao rotulo="O que entra" name="filtro" defaultValue={lista?.filtro}>
          {filtros.map((f) => (
            <option key={f} value={f}>
              {NOME_FILTRO[f]}
            </option>
          ))}
        </Selecao>
        {lista && (
          <p className="text-detalhe text-suave">
            Se mudar o que entra, quem sair da lista guarda o lugar e volta para ele se você mudar
            de novo.
          </p>
        )}
        {lista && (
          <CampoCategorias
            linhas={linhas}
            aoMudar={setLinhas}
            originais={lista.categorias}
            posicoes={posicoes}
            erro={erro}
          />
        )}
        {erro && !erro.campo && <Aviso className="font-semibold">{erro.texto}</Aviso>}
        <Botao
          variante="principal"
          type="submit"
          disabled={salvando}
          className="justify-self-start"
        >
          {lista ? "Salvar" : "Criar tier list"}
        </Botao>
      </form>
    </Janela>
  );
}
