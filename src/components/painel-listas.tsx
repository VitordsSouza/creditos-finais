"use client";

import { useState, useTransition } from "react";
import { criarLista } from "@/app/acoes";
import type { ResumoLista } from "@/db/consultas";
import { FILTROS, NOME_FILTRO } from "@/lib/dominio";
import { Aviso } from "./aviso";
import { Botao } from "./botao";
import { Entrada, focarCampo, primeiroErro, Selecao, type ErroDeCampo } from "./campo";
import { Janela } from "./janela";
import { MiniaturaDaLista } from "./miniatura-da-lista";

export function PainelListas({ listas }: { listas: ResumoLista[] }) {
  const [criando, setCriando] = useState(false);

  return (
    <aside id="tier-lists" aria-labelledby="titulo-listas" className="scroll-mt-topo">
      <h2 id="titulo-listas" className="titulo text-subtitulo">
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
              <MiniaturaDaLista lista={lista} />
            </li>
          ))}
        </ul>
      )}
      <Botao onClick={() => setCriando(true)} className="mt-4 w-full">
        Nova tier list
      </Botao>
      {criando && <NovaLista aoFechar={() => setCriando(false)} />}
    </aside>
  );
}

function NovaLista({ aoFechar }: { aoFechar: () => void }) {
  const [erro, setErro] = useState<ErroDeCampo>();
  const [salvando, iniciar] = useTransition();

  return (
    <Janela titulo="Nova tier list" aoFechar={aoFechar}>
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
            // Quando dá certo, a ação redireciona para a lista criada.
            const resultado = await criarLista(dados);
            if (resultado?.erro) setErro({ campo: resultado.campo, texto: resultado.erro });
            else aoFechar();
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
          placeholder="Jogos que fiz 100%"
        />
        <Selecao rotulo="O que entra" name="filtro">
          {FILTROS.map((f) => (
            <option key={f} value={f}>
              {NOME_FILTRO[f]}
            </option>
          ))}
        </Selecao>
        {erro && erro.campo !== "nome" && <Aviso className="font-semibold">{erro.texto}</Aviso>}
        <Botao
          variante="principal"
          type="submit"
          disabled={salvando}
          className="justify-self-start"
        >
          Criar tier list
        </Botao>
      </form>
    </Janela>
  );
}
