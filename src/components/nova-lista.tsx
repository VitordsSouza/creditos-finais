"use client";

import { useState, useTransition } from "react";
import { criarLista } from "@/app/acoes";
import { NOME_FILTRO, type Filtro } from "@/lib/dominio";
import { Aviso } from "./aviso";
import { Botao } from "./botao";
import { Entrada, focarCampo, primeiroErro, Selecao, type ErroDeCampo } from "./campo";
import { Janela } from "./janela";

/** O botão "Nova tier list" e a janela que ele abre. O primeiro filtro já vem escolhido. */
export function NovaLista({
  filtros,
  principal = false,
  className,
}: {
  filtros: readonly Filtro[];
  principal?: boolean;
  className?: string;
}) {
  const [aberta, setAberta] = useState(false);

  return (
    <>
      <Botao
        variante={principal ? "principal" : "contorno"}
        onClick={() => setAberta(true)}
        className={className}
      >
        Nova tier list
      </Botao>
      {aberta && <JanelaNovaLista filtros={filtros} aoFechar={() => setAberta(false)} />}
    </>
  );
}

function JanelaNovaLista({
  filtros,
  aoFechar,
}: {
  filtros: readonly Filtro[];
  aoFechar: () => void;
}) {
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
          placeholder={filtros[0] === "filme" ? "Filmes da década" : "Jogos que fiz 100%"}
        />
        <Selecao rotulo="O que entra" name="filtro">
          {filtros.map((f) => (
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
