"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { flushSync } from "react-dom";
import { excluirItem, guardarCapa, salvarItem } from "@/app/acoes";
import type { ItemDaColecao } from "@/db/consultas";
import type { Achado } from "@/lib/busca";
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
import { mudarEndereco } from "@/lib/endereco";
import { guardarExclusao } from "@/lib/exclusao";
import { escreverNota } from "@/lib/nota";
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
  type ErroDeCampo,
} from "./campo";
import { CampoNota } from "./campo-nota";
import { CampoTitulo } from "./campo-titulo";
import { Capa } from "./capa";
import { OfertaDoCatalogo } from "./catalogo";
import { Janela } from "./janela";

const ARTIGO: Record<Tipo, string> = { filme: "um filme", serie: "uma série", jogo: "um jogo" };

const TITULO_AO_ADICIONAR: Record<Secao, string> = {
  filmesESeries: "Adicionar filme ou série",
  jogos: "Adicionar jogo",
};

/** Nulo quando não há capa ou a busca falhou: o item entra do mesmo jeito. */
async function pedirCapa(codigo: string): Promise<string | null> {
  try {
    const resposta = await fetch(`/api/capa-da-obra?${new URLSearchParams({ codigo })}`);
    return ((await resposta.json()) as { capaUrl: string | null }).capaUrl;
  } catch {
    return null;
  }
}

type Guardado = { id: number; tipo: Tipo };

/** Hoje, no calendário deste computador e no formato do campo de data. */
const hoje = () => new Date().toLocaleDateString("sv-SE");

/** O que está escrito, para saber se algo mudou. Ao adicionar, só trocar o tipo não conta. */
function retrato(formulario: HTMLFormElement, novo: boolean) {
  const escritos = [...new FormData(formulario)].filter(
    ([campo, valor]) => valor !== "" && !(novo && campo === "tipo"),
  );
  return JSON.stringify(escritos);
}

type Props = {
  /** Só os tipos desta página. Sem ela, todos. */
  secao?: Secao;
  item: ItemDaColecao | null;
  /** Para avisar na hora quando um já existe. */
  colecao: ItemDaColecao[];
  aoAbrir: (item: ItemDaColecao) => void;
};

/** A janela de adicionar e editar. Cada "Adicionar e continuar" troca o formulário por um em branco. */
export function FormularioItem({
  tipoInicial,
  tituloInicial = "",
  aoFechar,
  aoExcluir,
  ...resto
}: Props & {
  tipoInicial: Tipo;
  /** Ao adicionar: já chega escrito e procurado. */
  tituloInicial?: string;
  /** Recebe o último item salvo, se houve algum. */
  aoFechar: (guardado?: Guardado) => void;
  /** Depois de fechar, quando o item foi excluído. */
  aoExcluir?: () => void;
}) {
  const { secao, item } = resto;
  const [tipo, setTipo] = useState<Tipo>(item?.tipo ?? tipoInicial);
  const [vez, setVez] = useState(0);
  const [guardado, setGuardado] = useState<Guardado & { titulo: string }>();
  const [perguntando, setPerguntando] = useState(false);
  const formulario = useRef<HTMLFormElement>(null);
  const inicial = useRef("");
  const antesDaPergunta = useRef<Element | null>(null);

  useEffect(() => {
    inicial.current = retrato(formulario.current!, item === null);
    if (vez > 0) focarCampo(formulario.current!, "titulo");
  }, [vez, item]);

  function tentarFechar() {
    if (perguntando) return;
    if (retrato(formulario.current!, item === null) === inicial.current) return aoFechar(guardado);
    antesDaPergunta.current = document.activeElement;
    setPerguntando(true);
  }

  function continuarEditando() {
    flushSync(() => setPerguntando(false));
    if (antesDaPergunta.current instanceof HTMLElement) antesDaPergunta.current.focus();
  }

  return (
    <Janela
      titulo={item ? "Editar item" : secao ? TITULO_AO_ADICIONAR[secao] : "Adicionar item"}
      aoFechar={tentarFechar}
    >
      {perguntando && (
        <Aviso
          className="mb-6"
          onKeyDown={(e) => {
            if (e.key !== "Escape") return;
            e.preventDefault();
            continuarEditando();
          }}
        >
          <p className="font-semibold">Fechar sem salvar? O que você escreveu se perde.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Botao autoFocus onClick={continuarEditando}>
              Continuar escrevendo
            </Botao>
            <Botao onClick={() => aoFechar(guardado)}>Fechar sem salvar</Botao>
          </div>
        </Aviso>
      )}
      <p role="status" className="mb-4 font-semibold break-words empty:hidden">
        {guardado && `${guardado.titulo} entrou na sua coleção.`}
      </p>
      <Campos
        key={vez}
        {...resto}
        tituloInicial={vez === 0 ? tituloInicial : ""}
        formulario={formulario}
        tipo={tipo}
        aoMudarTipo={setTipo}
        aoSalvar={(salvo, continuar) => {
          if (!continuar) return aoFechar(salvo);
          setGuardado(salvo);
          setPerguntando(false);
          setVez((v) => v + 1);
        }}
        aoExcluir={() => {
          aoFechar();
          aoExcluir?.();
        }}
      />
    </Janela>
  );
}

function Campos({
  secao,
  item,
  colecao,
  aoAbrir,
  tituloInicial,
  formulario,
  tipo,
  aoMudarTipo,
  aoSalvar,
  aoExcluir,
}: Props & {
  tituloInicial: string;
  formulario: React.RefObject<HTMLFormElement | null>;
  tipo: Tipo;
  aoMudarTipo: (tipo: Tipo) => void;
  aoSalvar: (salvo: Guardado & { titulo: string }, continuar: boolean) => void;
  aoExcluir: () => void;
}) {
  const tipos = secao ? TIPOS_DA_SECAO[secao] : TIPOS;
  const [titulo, setTitulo] = useState(item?.titulo ?? tituloInicial);
  const [ano, setAno] = useState(item?.ano?.toString() ?? "");
  const [capaUrl, setCapaUrl] = useState(item?.capaUrl ?? "");
  const [trocandoCapa, setTrocandoCapa] = useState(false);
  const [semImagem, setSemImagem] = useState<string[]>([]);
  const [nota, setNota] = useState(item?.nota == null ? "" : escreverNota(item.nota));
  const [concluidoEm, setConcluidoEm] = useState(item?.concluidoEm ?? "");
  const [ligado, setLigado] = useState<Vinculo | null>(
    item?.vinculos.find((v) => vinculoServe(item.tipo, v)) ?? null,
  );
  // A capa do catálogo chega depois da escolha. Guarda a promessa para o caso de salvarem antes.
  const [procurandoCapa, setProcurandoCapa] = useState(false);
  const capaPedida = useRef<{ codigo: string; capa: Promise<string | null> } | null>(null);
  // Só o título igual é dúvida: espera a pessoa terminar de escrever para perguntar.
  const [conferir, setConferir] = useState(false);
  // "Adicionar mesmo assim" repete a escolha feita antes do aviso.
  const continuar = useRef(false);
  const caixaDoAviso = useRef<HTMLDivElement>(null);
  const [erro, setErro] = useState<ErroDeCampo>();
  const [salvando, iniciar] = useTransition();

  // Trocar de Filme para Série suspende o vínculo; voltar para Filme o recupera.
  const vinculo = ligado && vinculoServe(tipo, ligado) ? ligado : null;
  const repetido = acharRepetido(
    { id: item?.id ?? null, tipo, titulo, ano: Number(ano) || null, vinculo },
    colecao,
  );
  const aviso = repetido && (repetido.certeza || conferir) ? repetido : null;

  const erroEm = (campo: string) => (erro?.campo === campo ? erro.texto : undefined);
  const corrigir = (campo: string) => {
    if (erroEm(campo)) setErro(undefined);
  };

  function procurarCapa({ vinculo, capaUrl }: Achado) {
    const pedida =
      vinculo.fonte === "imdb" && !capaUrl
        ? { codigo: vinculo.codigo, capa: pedirCapa(vinculo.codigo) }
        : null;
    capaPedida.current = pedida;
    setProcurandoCapa(pedida !== null);
    void pedida?.capa.then((capa) => {
      // Enquanto isso, a pessoa pode ter escolhido outra obra ou colado um link.
      if (capaPedida.current !== pedida) return;
      setProcurandoCapa(false);
      if (capa) setCapaUrl((atual) => atual || capa);
    });
  }

  function enviar(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const botao = (e.nativeEvent as SubmitEvent).submitter;
    if (botao instanceof HTMLButtonElement && botao.value) {
      continuar.current = botao.value === "continuar";
    }
    const recusado = primeiroErro(form);
    setErro(recusado);
    if (recusado) return focarCampo(form, recusado.campo);
    if (repetido && !aviso) {
      // O botão usado agora sai da tela: o foco segue para o aviso, que também rola até aparecer.
      flushSync(() => setConferir(true));
      caixaDoAviso.current?.focus();
      return;
    }
    if (repetido?.certeza) return;
    const dados = new FormData(form);
    // O aviso já está na tela, então enviar de novo é dizer "mesmo assim".
    const mesmoAssim = aviso !== null;
    iniciar(async () => {
      try {
        const { id, erro, campo } = await salvarItem(item?.id ?? null, dados, { mesmoAssim });
        if (id !== undefined) {
          const pedida = capaPedida.current;
          if (!dados.get("capaUrl") && pedida && pedida.codigo === dados.get("codigo")) {
            void pedida.capa
              .then((capa) => (capa ? guardarCapa(id, capa) : undefined))
              .catch(() => {});
          }
          return aoSalvar({ id, tipo, titulo: titulo.trim() }, continuar.current);
        }
        if (campo === "capaUrl") flushSync(() => setTrocandoCapa(true));
        setErro({ campo, texto: erro ?? "Não foi possível salvar." });
        focarCampo(form, campo);
      } catch {
        setErro({ texto: "Não foi possível salvar. Confira se o servidor do app está rodando." });
      }
    });
  }

  function excluir(id: number) {
    iniciar(async () => {
      try {
        guardarExclusao(await excluirItem(id));
        if (new URLSearchParams(window.location.search).get("item") === String(id)) {
          mudarEndereco({ item: null });
        }
        aoExcluir();
      } catch {
        setErro({ texto: "Não foi possível excluir. Confira se o servidor do app está rodando." });
      }
    });
  }

  return (
    <form
      ref={formulario}
      onSubmit={enviar}
      onChange={(e) => corrigir(e.target.name)}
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
                  aoMudarTipo(t);
                  setConferir(false);
                }}
              />
            ))}
          </div>
        </fieldset>
      )}

      {tipo !== "jogo" && (
        <OfertaDoCatalogo enquantoIsso="Você pode preencher à mão ou fechar esta janela: o download continua." />
      )}

      <div className="flex items-start gap-4">
        {/* Confirma que a obra é a certa. Sem imagem, mostra a capa que o app desenha. */}
        <div
          aria-hidden
          className="w-20 shrink-0 sm:w-24"
          onErrorCapture={(e) => {
            // A cópia guardada também pode falhar; o aviso é só sobre o link.
            const link = URL.canParse(capaUrl) ? new URL(capaUrl).href : capaUrl;
            if ((e.target as HTMLImageElement).src === link)
              setSemImagem((antes) => [...antes, capaUrl]);
          }}
        >
          <Capa
            item={{
              // A cópia guardada é da capa salva; depois de trocar o link, vale o link.
              id: capaUrl === item?.capaUrl ? item.id : undefined,
              titulo,
              tipo,
              ano: Number(ano) || null,
              capaUrl: /^https?:\/\/[^/]+\/./i.test(capaUrl) ? capaUrl : null,
              nota: null,
            }}
            compacta
          />
        </div>
        <div className="grid min-w-0 flex-1 gap-2">
          <div className="relative grid grid-cols-[1fr_5rem] items-start gap-3">
            <CampoTitulo
              tipo={tipo}
              valor={titulo}
              procurarAoAbrir={!item && tituloInicial !== ""}
              erro={erroEm("titulo")}
              aoMudar={(novo) => {
                if (trocouDeTitulo(titulo, novo)) setLigado(null);
                setTitulo(novo);
                setConferir(false);
              }}
              aoEscolher={(achado) => {
                flushSync(() => {
                  setTitulo(achado.titulo);
                  setAno(achado.ano?.toString() ?? "");
                  setCapaUrl(achado.capaUrl ?? "");
                  setLigado(achado.vinculo);
                  setConferir(true);
                  setErro(undefined);
                });
                procurarCapa(achado);
                // O próximo passo é a nota, a não ser que o item já exista.
                if (caixaDoAviso.current) caixaDoAviso.current.focus();
                else focarCampo(formulario.current!, "nota");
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
          {trocandoCapa ? (
            <div>
              <Entrada
                autoFocus
                rotulo="Link da capa"
                erro={erroEm("capaUrl")}
                name="capaUrl"
                type="url"
                data-erro="O link da capa precisa começar com http:// ou https://."
                value={capaUrl}
                onChange={(e) => setCapaUrl(e.target.value)}
                placeholder="https://"
              />
              <p role="status" className="mt-1 text-detalhe text-suave empty:hidden">
                {semImagem.includes(capaUrl) &&
                  "Este link não abre uma imagem. Copie o endereço da imagem, não o da página."}
              </p>
            </div>
          ) : (
            <div>
              <input type="hidden" name="capaUrl" value={capaUrl} />
              <Botao variante="apoio" onClick={() => setTrocandoCapa(true)}>
                Trocar capa
              </Botao>
              <p role="status" className="text-detalhe text-suave empty:hidden">
                {procurandoCapa && "Procurando a capa…"}
              </p>
            </div>
          )}
        </div>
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

      <CampoNota
        valor={nota}
        erro={erroEm("nota")}
        aoMudar={(nova) => {
          setNota(nova);
          corrigir("nota");
        }}
      />

      {tipo === "jogo" && (
        <Marcacao
          rotulo="Platinei este jogo"
          name="completou100"
          defaultChecked={item?.completou100}
        />
      )}

      <div className="grid grid-cols-[1fr_auto] gap-x-2">
        <Entrada
          emGrade
          rotulo={tipo === "jogo" ? "Terminei em, se terminou" : "Terminei em"}
          erro={erroEm("concluidoEm")}
          type="date"
          name="concluidoEm"
          data-erro="Complete a data ou apague o que escreveu."
          value={concluidoEm}
          onChange={(e) => setConcluidoEm(e.target.value)}
        />
        <Botao
          className="self-end"
          onClick={() => {
            setConcluidoEm(hoje());
            corrigir("concluidoEm");
          }}
        >
          Hoje
        </Botao>
      </div>

      <AreaDeTexto
        rotulo="Comentário"
        name="comentario"
        rows={2}
        defaultValue={item?.comentario ?? ""}
      />

      {erro && !erro.campo && <Aviso className="font-semibold">{erro.texto}</Aviso>}

      <div className="flex flex-wrap items-center gap-3">
        {/* Com o aviso na tela, a escolha é feita nele. */}
        {!aviso && (
          <Botao variante="principal" type="submit" value="fechar" disabled={salvando}>
            {item ? "Salvar" : "Adicionar"}
          </Botao>
        )}
        {!aviso && !item && (
          <Botao type="submit" value="continuar" disabled={salvando}>
            Adicionar e continuar
          </Botao>
        )}
        {item && (
          <Botao disabled={salvando} onClick={() => excluir(item.id)} className="ml-auto">
            Excluir
          </Botao>
        )}
      </div>
    </form>
  );
}
