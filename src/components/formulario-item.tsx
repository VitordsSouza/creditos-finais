"use client";

import { useRef, useState, useTransition } from "react";
import { flushSync } from "react-dom";
import { excluirItem, salvarItem } from "@/app/acoes";
import type { ItemDaColecao } from "@/db/consultas";
import {
  formatarNota,
  NOME_TIPO,
  TIPOS,
  TIPOS_DA_SECAO,
  trocouDeTitulo,
  vinculoServe,
  type Secao,
  type Tipo,
  type Vinculo,
} from "@/lib/dominio";
import { acharRepetido } from "@/lib/repetidos";
import { Aviso } from "./aviso";
import { Botao } from "./botao";
import {
  AreaDeTexto,
  Entrada,
  focarCampo,
  Marcacao,
  Opcao,
  primeiroErro,
  Regua,
  type ErroDeCampo,
} from "./campo";
import { CampoTitulo } from "./campo-titulo";
import { Capa } from "./capa";
import { Janela } from "./janela";

const ARTIGO: Record<Tipo, string> = { filme: "um filme", serie: "uma série", jogo: "um jogo" };

const TITULO_AO_ADICIONAR: Record<Secao, string> = {
  filmesESeries: "Adicionar filme ou série",
  jogos: "Adicionar jogo",
};

export function FormularioItem({
  secao,
  item,
  colecao,
  tipoInicial,
  aoAbrir,
  aoFechar,
}: {
  /** Só os tipos desta página. Sem ela, todos. */
  secao?: Secao;
  item: ItemDaColecao | null;
  /** Para avisar na hora quando um já existe. */
  colecao: ItemDaColecao[];
  tipoInicial: Tipo;
  aoAbrir: (item: ItemDaColecao) => void;
  aoFechar: () => void;
}) {
  const tipos = secao ? TIPOS_DA_SECAO[secao] : TIPOS;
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
  const [erro, setErro] = useState<ErroDeCampo>();
  const [confirmando, setConfirmando] = useState(false);
  const [salvando, iniciar] = useTransition();

  // Trocar de Filme para Série suspende o vínculo; voltar para Filme o recupera.
  const vinculo = ligado && vinculoServe(tipo, ligado) ? ligado : null;
  const repetido = acharRepetido(
    { id: item?.id ?? null, tipo, titulo, ano: Number(ano) || null, vinculo },
    colecao,
  );
  const aviso = repetido && (repetido.certeza || conferir) ? repetido : null;

  const erroEm = (campo: string) => (erro?.campo === campo ? erro.texto : undefined);

  function enviar(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const formulario = e.currentTarget;
    const recusado = primeiroErro(formulario);
    setErro(recusado);
    if (recusado) return focarCampo(formulario, recusado.campo);
    if (repetido && !aviso) {
      // O botão usado agora sai da tela: o foco segue para o aviso, que também rola até aparecer.
      flushSync(() => setConferir(true));
      caixaDoAviso.current?.focus();
      return;
    }
    if (repetido?.certeza) return;
    const dados = new FormData(formulario);
    // O aviso já está na tela, então enviar de novo é dizer "mesmo assim".
    const mesmoAssim = aviso !== null;
    iniciar(async () => {
      try {
        const { erro, campo } = await salvarItem(item?.id ?? null, dados, { mesmoAssim });
        if (!erro) return aoFechar();
        setErro({ campo, texto: erro });
        focarCampo(formulario, campo);
      } catch {
        setErro({ texto: "Não foi possível salvar. Confira se o servidor do app está rodando." });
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
        setErro({ texto: "Não foi possível excluir. Confira se o servidor do app está rodando." });
      }
    });
  }

  return (
    <Janela
      titulo={item ? "Editar item" : secao ? TITULO_AO_ADICIONAR[secao] : "Adicionar item"}
      aoFechar={aoFechar}
    >
      <form
        onSubmit={enviar}
        onChange={(e) => {
          if (erroEm(e.target.name)) setErro(undefined);
        }}
        noValidate
        className="grid gap-6"
      >
        {tipos.length === 1 ? (
          <input type="hidden" name="tipo" value={tipo} />
        ) : (
          <fieldset>
            <legend className="sr-only">Tipo</legend>
            <div className={`grid gap-2 ${tipos.length === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
              {tipos.map((t) => (
                <Opcao
                  key={t}
                  nome={NOME_TIPO[t].um}
                  name="tipo"
                  value={t}
                  checked={tipo === t}
                  onChange={() => {
                    setTipo(t);
                    setConferir(false);
                  }}
                />
              ))}
            </div>
          </fieldset>
        )}

        <div className="relative grid grid-cols-[1fr_6rem] items-start gap-3">
          <CampoTitulo
            tipo={tipo}
            valor={titulo}
            erro={erroEm("titulo")}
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
          <Entrada
            rotulo="Ano"
            erro={erroEm("ano")}
            name="ano"
            value={ano}
            onChange={(e) => setAno(e.target.value)}
            inputMode="numeric"
            maxLength={4}
            autoComplete="off"
          />
        </div>

        {vinculo && (
          <>
            <input type="hidden" name="fonte" value={vinculo.fonte} />
            <input type="hidden" name="codigo" value={vinculo.codigo} />
          </>
        )}

        {aviso && (
          <Aviso ref={caixaDoAviso} tabIndex={-1} className="flex gap-3">
            <div className="w-13 shrink-0">
              <Capa item={aviso.item} compacta />
            </div>
            <div className="min-w-0">
              <p className="font-semibold break-words">
                {aviso.certeza
                  ? `${aviso.item.titulo} já está na sua coleção`
                  : `Você já tem ${ARTIGO[aviso.item.tipo]} com o título ${aviso.item.titulo}`}
              </p>
              <p className="text-detalhe text-suave">
                {NOME_TIPO[aviso.item.tipo].um}
                {aviso.item.ano && ` de ${aviso.item.ano}`},{" "}
                {aviso.item.nota === null ? "sem nota" : `nota ${formatarNota(aviso.item.nota)}`}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Botao variante="principal" onClick={() => aoAbrir(aviso.item)}>
                  Abrir o que já tenho
                </Botao>
                {!aviso.certeza && (
                  <Botao type="submit" disabled={salvando}>
                    Adicionar mesmo assim
                  </Botao>
                )}
              </div>
            </div>
          </Aviso>
        )}

        <div className="grid grid-cols-[6rem_1fr] gap-x-4">
          <Entrada
            nota
            rotulo="Nota"
            erro={erroEm("nota")}
            name="nota"
            type="number"
            min={0}
            max={10}
            step={0.1}
            data-erro="A nota vai de 0 a 10, com uma casa depois da vírgula."
            value={nota}
            onChange={(e) => setNota(e.target.value)}
            placeholder="–"
          />
          <Regua
            aria-label="Ajustar nota"
            min={0}
            max={10}
            step={0.1}
            value={nota || 0}
            onChange={(e) => {
              setNota(e.target.value);
              if (erroEm("nota")) setErro(undefined);
            }}
          />
        </div>

        {tipo === "jogo" && (
          <Marcacao
            rotulo="Completei 100% deste jogo"
            name="completou100"
            defaultChecked={item?.completou100}
          />
        )}

        <Entrada
          rotulo="Terminei em"
          erro={erroEm("concluidoEm")}
          type="date"
          name="concluidoEm"
          data-erro="Complete a data ou apague o que escreveu."
          defaultValue={item?.concluidoEm ?? ""}
        />

        <Entrada
          rotulo="Link da capa"
          erro={erroEm("capaUrl")}
          name="capaUrl"
          type="url"
          data-erro="O link da capa precisa começar com http:// ou https://."
          value={capaUrl}
          onChange={(e) => setCapaUrl(e.target.value)}
          placeholder="https://"
        />

        <AreaDeTexto
          rotulo="Comentário"
          name="comentario"
          rows={2}
          defaultValue={item?.comentario ?? ""}
        />

        {erro && !erro.campo && <Aviso className="font-semibold">{erro.texto}</Aviso>}

        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Com o aviso na tela, a escolha é feita nele. */}
          {!aviso && (
            <Botao variante="principal" type="submit" disabled={salvando}>
              {item ? "Salvar" : "Adicionar"}
            </Botao>
          )}
          {item && (
            <Botao
              disabled={salvando}
              onClick={() => (confirmando ? excluir() : setConfirmando(true))}
            >
              {confirmando ? "Confirmar exclusão" : "Excluir"}
            </Botao>
          )}
        </div>
      </form>
    </Janela>
  );
}
