"use client";

import { useState, useTransition } from "react";
import { excluirItem, salvarItem } from "@/app/acoes";
import type { Item } from "@/db/schema";
import { NOME_TIPO, TIPOS, type Tipo } from "@/lib/dominio";
import { CampoTitulo } from "./campo-titulo";
import { Janela } from "./janela";

export function FormularioItem({
  item,
  tipoInicial,
  aoFechar,
}: {
  item: Item | null;
  tipoInicial: Tipo;
  aoFechar: () => void;
}) {
  const [tipo, setTipo] = useState<Tipo>(item?.tipo ?? tipoInicial);
  const [titulo, setTitulo] = useState(item?.titulo ?? "");
  const [ano, setAno] = useState(item?.ano?.toString() ?? "");
  const [capaUrl, setCapaUrl] = useState(item?.capaUrl ?? "");
  const [nota, setNota] = useState(item?.nota?.toString() ?? "");
  const [erro, setErro] = useState<string>();
  const [confirmando, setConfirmando] = useState(false);
  const [salvando, iniciar] = useTransition();

  function enviar(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const dados = new FormData(e.currentTarget);
    iniciar(async () => {
      try {
        const { erro } = await salvarItem(item?.id ?? null, dados);
        if (erro) setErro(erro);
        else aoFechar();
      } catch {
        setErro("Não foi possível salvar. Confira se o servidor do app está rodando.");
      }
    });
  }

  function excluir() {
    if (!item) return;
    iniciar(async () => {
      try {
        await excluirItem(item.id);
        aoFechar();
      } catch {
        setErro("Não foi possível excluir. Confira se o servidor do app está rodando.");
      }
    });
  }

  return (
    <Janela titulo={item ? "Editar item" : "Adicionar item"} aoFechar={aoFechar}>
      <form onSubmit={enviar} className="grid gap-5">
        <fieldset>
          <legend className="sr-only">Tipo</legend>
          <div className="grid grid-cols-3 gap-2">
            {TIPOS.map((t) => (
              <label
                key={t}
                className="relative flex min-h-11 items-center justify-center rounded-[2px] border border-suave font-semibold has-checked:border-texto has-checked:bg-texto has-checked:text-fundo has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-texto"
              >
                <input
                  type="radio"
                  name="tipo"
                  value={t}
                  checked={tipo === t}
                  onChange={() => setTipo(t)}
                  className="sr-only"
                />
                {NOME_TIPO[t].um}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="relative grid grid-cols-[1fr_6rem] items-start gap-3">
          <CampoTitulo
            tipo={tipo}
            valor={titulo}
            aoMudar={setTitulo}
            aoEscolher={(achado) => {
              setTitulo(achado.titulo);
              setAno(achado.ano?.toString() ?? "");
              setCapaUrl(achado.capaUrl ?? "");
            }}
          />
          <label className="grid gap-1.5 font-semibold">
            Ano
            <input
              name="ano"
              value={ano}
              onChange={(e) => setAno(e.target.value)}
              inputMode="numeric"
              maxLength={4}
              autoComplete="off"
              className="campo font-normal"
            />
          </label>
        </div>

        <div className="grid grid-cols-[6rem_1fr] items-end gap-4">
          <label className="grid gap-1.5 font-semibold">
            Nota
            <input
              name="nota"
              type="number"
              min={0}
              max={10}
              step={0.1}
              value={nota}
              onChange={(e) => setNota(e.target.value)}
              placeholder="–"
              className="campo titulo text-xl"
            />
          </label>
          <input
            type="range"
            aria-label="Ajustar nota"
            min={0}
            max={10}
            step={0.1}
            value={nota || 0}
            onChange={(e) => setNota(e.target.value)}
            className="mb-4 w-full accent-secundaria"
          />
        </div>

        {tipo === "jogo" && (
          <label className="flex min-h-11 items-center gap-3 font-semibold">
            <input
              type="checkbox"
              name="completou100"
              defaultChecked={item?.completou100}
              className="size-5 accent-secundaria"
            />
            Completei 100% deste jogo
          </label>
        )}

        <label className="grid gap-1.5 font-semibold">
          Terminei em
          <input
            type="date"
            name="concluidoEm"
            defaultValue={item?.concluidoEm ?? ""}
            className="campo font-normal"
          />
        </label>

        <label className="grid gap-1.5 font-semibold">
          Link da capa
          <input
            name="capaUrl"
            type="url"
            value={capaUrl}
            onChange={(e) => setCapaUrl(e.target.value)}
            placeholder="https://"
            className="campo font-normal"
          />
        </label>

        <label className="grid gap-1.5 font-semibold">
          Comentário
          <textarea
            name="comentario"
            rows={2}
            defaultValue={item?.comentario ?? ""}
            className="campo font-normal"
          />
        </label>

        {erro && (
          <p role="alert" className="rounded border-2 border-texto px-3 py-2 font-semibold">
            {erro}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="submit"
            disabled={salvando}
            className="botao bg-secundaria text-sobre-secundaria"
          >
            {item ? "Salvar" : "Adicionar"}
          </button>
          {item && (
            <button
              type="button"
              disabled={salvando}
              onClick={() => (confirmando ? excluir() : setConfirmando(true))}
              className="botao border border-suave"
            >
              {confirmando ? "Confirmar exclusão" : "Excluir"}
            </button>
          )}
        </div>
      </form>
    </Janela>
  );
}
