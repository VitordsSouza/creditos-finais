"use client";

import { useRef, useState, useTransition } from "react";
import { flushSync } from "react-dom";
import { excluirItem, salvarItem } from "@/app/acoes";
import type { ItemDaColecao } from "@/db/consultas";
import {
  formatarNota,
  NOME_TIPO,
  TIPOS,
  trocouDeTitulo,
  vinculoServe,
  type Tipo,
  type Vinculo,
} from "@/lib/dominio";
import { acharRepetido } from "@/lib/repetidos";
import { CampoTitulo } from "./campo-titulo";
import { Capa } from "./capa";
import { Janela } from "./janela";

const ARTIGO: Record<Tipo, string> = { filme: "um filme", serie: "uma série", jogo: "um jogo" };

export function FormularioItem({
  item,
  colecao,
  tipoInicial,
  aoAbrir,
  aoFechar,
}: {
  item: ItemDaColecao | null;
  /** Para avisar na hora quando o item já existe. */
  colecao: ItemDaColecao[];
  tipoInicial: Tipo;
  aoAbrir: (item: ItemDaColecao) => void;
  aoFechar: () => void;
}) {
  const [tipo, setTipo] = useState<Tipo>(item?.tipo ?? tipoInicial);
  const [titulo, setTitulo] = useState(item?.titulo ?? "");
  const [ano, setAno] = useState(item?.ano?.toString() ?? "");
  const [capaUrl, setCapaUrl] = useState(item?.capaUrl ?? "");
  const [nota, setNota] = useState(item?.nota?.toString() ?? "");
  const [ligado, setLigado] = useState<Vinculo | null>(
    item?.vinculos.find((v) => vinculoServe(item.tipo, v)) ?? null,
  );
  // Só o título igual é dúvida: espera a pessoa terminar de escrever para perguntar.
  const [conferir, setConferir] = useState(false);
  const caixaDoAviso = useRef<HTMLDivElement>(null);
  const [erro, setErro] = useState<string>();
  const [confirmando, setConfirmando] = useState(false);
  const [salvando, iniciar] = useTransition();

  // Trocar de Filme para Série suspende o vínculo; voltar para Filme o recupera.
  const vinculo = ligado && vinculoServe(tipo, ligado) ? ligado : null;
  const repetido = acharRepetido(
    { id: item?.id ?? null, tipo, titulo, ano: Number(ano) || null, vinculo },
    colecao,
  );
  const aviso = repetido && (repetido.certeza || conferir) ? repetido : null;

  function enviar(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (repetido && !aviso) {
      // O botão usado agora sai da tela: o foco segue para o aviso, que também rola até aparecer.
      flushSync(() => setConferir(true));
      caixaDoAviso.current?.focus();
      return;
    }
    if (repetido?.certeza) return;
    const dados = new FormData(e.currentTarget);
    // O aviso já está na tela, então enviar de novo é dizer "mesmo assim".
    const mesmoAssim = aviso !== null;
    iniciar(async () => {
      try {
        const { erro } = await salvarItem(item?.id ?? null, dados, { mesmoAssim });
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
                  onChange={() => {
                    setTipo(t);
                    setConferir(false);
                  }}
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
            aoMudar={(novo) => {
              if (trocouDeTitulo(titulo, novo)) setLigado(null);
              setTitulo(novo);
              setConferir(false);
            }}
            aoEscolher={(achado) => {
              setTitulo(achado.titulo);
              setAno(achado.ano?.toString() ?? "");
              setCapaUrl(achado.capaUrl ?? "");
              setLigado(achado.vinculo);
              setConferir(true);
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

        {vinculo && (
          <>
            <input type="hidden" name="fonte" value={vinculo.fonte} />
            <input type="hidden" name="codigo" value={vinculo.codigo} />
          </>
        )}

        {aviso && (
          <div
            ref={caixaDoAviso}
            tabIndex={-1}
            role="alert"
            className="flex gap-3 rounded-[2px] border-2 border-texto p-3"
          >
            <div className="w-13 shrink-0">
              <Capa item={aviso.item} compacta />
            </div>
            <div className="min-w-0">
              <p className="font-semibold break-words">
                {aviso.certeza
                  ? `${aviso.item.titulo} já está na sua coleção`
                  : `Você já tem ${ARTIGO[aviso.item.tipo]} com o título ${aviso.item.titulo}`}
              </p>
              <p className="text-sm text-suave">
                {NOME_TIPO[aviso.item.tipo].um}
                {aviso.item.ano && ` de ${aviso.item.ano}`},{" "}
                {aviso.item.nota === null ? "sem nota" : `nota ${formatarNota(aviso.item.nota)}`}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => aoAbrir(aviso.item)}
                  className="botao bg-secundaria text-sobre-secundaria"
                >
                  Abrir o que já tenho
                </button>
                {!aviso.certeza && (
                  <button type="submit" disabled={salvando} className="botao border border-suave">
                    Adicionar mesmo assim
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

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
          {/* Com o aviso na tela, a escolha é feita nele. */}
          {!aviso && (
            <button
              type="submit"
              disabled={salvando}
              className="botao bg-secundaria text-sobre-secundaria"
            >
              {item ? "Salvar" : "Adicionar"}
            </button>
          )}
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
