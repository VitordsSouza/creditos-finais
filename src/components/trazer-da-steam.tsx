"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { trazerDaSteam } from "@/app/acoes";
import type { JogoParaTrazer, Leitura, NoticiaDaSteam } from "@/lib/jogos-da-steam";
import { simplificar } from "@/lib/repetidos";
import { Aviso } from "./aviso";
import { Botao, BotaoLink } from "./botao";
import { Cabecalho } from "./cabecalho";
import { CampoDeBusca, MarcacaoNaCapa } from "./campo";
import { Capa } from "./capa";

const TITULO = "Trazer da Steam";
const jogos = (n: number) => (n === 1 ? "1 jogo" : `${n.toLocaleString("pt-BR")} jogos`);

function OQueFica() {
  return (
    <p className="max-w-prose text-detalhe text-suave">
      De cada jogo escolhido, ficam guardados só neste computador o título, o ano, a capa, a platina
      e o código dele na Steam.
    </p>
  );
}

/** Enquanto falta a chave ou o perfil. */
export function LigarSteam() {
  const router = useRouter();
  const [ocupado, iniciar] = useTransition();
  return (
    <>
      <Cabecalho titulo={TITULO}>Falta ligar a sua conta.</Cabecalho>
      <main className="pagina grid justify-items-start gap-6 pt-6 pb-12">
        <ol className="grid max-w-prose list-decimal gap-4 pl-6">
          <li>
            Peça a chave gratuita em{" "}
            <a
              href="https://steamcommunity.com/dev/apikey"
              target="_blank"
              rel="noreferrer"
              className="font-semibold underline underline-offset-4"
            >
              steamcommunity.com/dev/apikey
              <span className="sr-only"> (abre em outra aba)</span>
            </a>
            . No domínio, escreva <strong className="font-semibold">localhost</strong>. A Steam só
            dá a chave a contas que já gastaram 5 dólares na loja.
          </li>
          <li>
            No seu perfil da Steam, em Editar perfil, Privacidade, deixe “Detalhes dos jogos” como
            público.
          </li>
          <li>
            No arquivo <strong className="font-semibold">.env.local</strong>, na pasta do app,
            escreva estas duas linhas:
            <pre className="mt-2 overflow-x-auto rounded-canto bg-superficie p-3">
              {"STEAM_KEY=sua-chave\nSTEAM_PERFIL=link-do-seu-perfil"}
            </pre>
          </li>
          <li>Feche o app, abra de novo e volte aqui.</li>
        </ol>
        <p className="max-w-prose text-suave">
          A chave fica só neste computador. O app apenas lê os seus jogos e as conquistas: não muda
          nada na Steam.
        </p>
        <Botao disabled={ocupado} onClick={() => iniciar(() => router.refresh())}>
          Tentar de novo
        </Botao>
      </main>
    </>
  );
}

type Estado = { feitos: number; total: number } | { erro: string } | { pronto: Leitura } | null;

/** A resposta chega em linhas. Cada uma vira o estado da tela. */
async function acompanhar(sinal: AbortSignal, aoSaber: (noticia: NoticiaDaSteam) => void) {
  try {
    const resposta = await fetch("/api/steam", { signal: sinal });
    if (!resposta.ok || !resposta.body) throw new Error();
    let resto = "";
    let ultima: NoticiaDaSteam | undefined;
    const leitor = resposta.body.pipeThrough(new TextDecoderStream()).getReader();
    for (let parte = await leitor.read(); !parte.done; parte = await leitor.read()) {
      const linhas = (resto + parte.value).split("\n");
      resto = linhas.pop()!;
      for (const linha of linhas) aoSaber((ultima = JSON.parse(linha) as NoticiaDaSteam));
    }
    // O app pode ter sido fechado no meio da leitura.
    if (!ultima || "feitos" in ultima) throw new Error();
  } catch {
    if (sinal.aborted) return;
    aoSaber({ erro: "A leitura parou no meio. Confira se o servidor do app está rodando." });
  }
}

export function TrazerDaSteam() {
  const [estado, setEstado] = useState<Estado>(null);
  const [tentativa, setTentativa] = useState(0);
  const [trazidos, setTrazidos] = useState<{ novos: number; platinas: number }>();

  useEffect(() => {
    const parar = new AbortController();
    void acompanhar(parar.signal, setEstado);
    return () => parar.abort();
  }, [tentativa]);

  function lerDeNovo() {
    setEstado(null);
    setTentativa((n) => n + 1);
  }

  if (trazidos) return <Trazidos {...trazidos} />;

  if (estado && "erro" in estado) {
    return (
      <>
        <Cabecalho titulo={TITULO}>Nada foi trazido.</Cabecalho>
        <main className="pagina pt-6 pb-12">
          <Aviso className="max-w-prose font-semibold">{estado.erro}</Aviso>
          <Botao onClick={lerDeNovo} className="mt-4">
            Tentar de novo
          </Botao>
        </main>
      </>
    );
  }

  if (estado && "pronto" in estado) {
    return <Escolha leitura={estado.pronto} aoTrazer={setTrazidos} aoLerDeNovo={lerDeNovo} />;
  }

  return (
    <>
      <Cabecalho titulo={TITULO}>Lendo os seus jogos e as conquistas…</Cabecalho>
      <main className="pagina grid gap-3 pt-6 pb-12">
        <p className="tabular-nums">
          {estado ? `${estado.feitos} de ${jogos(estado.total)}` : "Procurando a sua conta…"}
        </p>
        <progress
          aria-label="Leitura da Steam"
          max={estado?.total || 1}
          value={estado?.feitos ?? 0}
          className="andamento w-full max-w-prose"
        />
        <p className="text-suave">Nada entra na coleção sem você escolher.</p>
      </main>
    </>
  );
}

function Trazidos({ novos, platinas }: { novos: number; platinas: number }) {
  const partes = [
    novos > 0 && `${jogos(novos)} ${novos === 1 ? "entrou" : "entraram"} na coleção`,
    platinas > 0 &&
      `${platinas === 1 ? "1 que já estava lá ganhou" : `${platinas} que já estavam lá ganharam`} a platina`,
  ].filter(Boolean);
  return (
    <>
      <Cabecalho titulo={TITULO}>Pronto.</Cabecalho>
      <main className="pagina pt-6 pb-12">
        {/* O botão usado sumiu da tela: o foco vem para o resultado, que é lido em voz alta. */}
        <h2
          ref={(titulo) => titulo?.focus()}
          tabIndex={-1}
          className="titulo text-subtitulo text-realce"
        >
          {partes.length ? `${partes.join(", e ")}.` : "Todos já estavam na coleção."}
        </h2>
        {novos > 0 && <p className="mt-2 text-suave">Os jogos entram sem nota.</p>}
        <div className="mt-6 flex flex-wrap gap-2">
          {novos > 0 && (
            <BotaoLink variante="principal" href="/jogos?nota=sem">
              Ver os que estão sem nota
            </BotaoLink>
          )}
          <BotaoLink href="/jogos">Ver todos os jogos</BotaoLink>
        </div>
      </main>
    </>
  );
}

function Escolha({
  leitura: { platinados, outros, naColecao },
  aoTrazer,
  aoLerDeNovo,
}: {
  leitura: Leitura;
  aoTrazer: (trazidos: { novos: number; platinas: number }) => void;
  aoLerDeNovo: () => void;
}) {
  const todos = [...platinados, ...outros];
  const [escolhidos, setEscolhidos] = useState(
    () => new Set(todos.filter((j) => j.marcado).map((j) => j.codigo)),
  );
  const [busca, setBusca] = useState("");
  const [erro, setErro] = useState<string>();
  const [ocupado, iniciar] = useTransition();

  const procurado = busca.trim() && simplificar(busca);
  const achados = outros.filter((j) => simplificar(j.titulo).includes(procurado));
  const semResposta = outros.filter((j) => j.semResposta).length;

  function trocar(codigo: string) {
    setEscolhidos((antes) => {
      const depois = new Set(antes);
      if (!depois.delete(codigo)) depois.add(codigo);
      return depois;
    });
  }

  function trazer() {
    setErro(undefined);
    iniciar(async () => {
      try {
        const resultado = await trazerDaSteam(
          todos
            .filter((j) => escolhidos.has(j.codigo))
            .map(({ codigo, titulo, ano, capaUrl, platinado }) => ({
              codigo,
              titulo,
              ano,
              capaUrl,
              platinado,
            })),
        );
        if ("erro" in resultado) setErro(resultado.erro);
        else aoTrazer(resultado);
      } catch {
        setErro("Nada foi salvo. Confira se o servidor do app está rodando.");
      }
    });
  }

  const grade = (lista: JogoParaTrazer[]) => (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
      {lista.map((jogo) => (
        <li key={jogo.codigo}>
          <Cartao
            jogo={jogo}
            escolhido={escolhidos.has(jogo.codigo)}
            aoTrocar={() => trocar(jogo.codigo)}
          />
        </li>
      ))}
    </ul>
  );

  const resumo = [
    `${jogos(todos.length + naColecao)} na conta, sem contar os que você nunca abriu.`,
    naColecao > 0 && `${naColecao} já ${naColecao === 1 ? "está" : "estão"} na coleção.`,
  ];

  if (todos.length === 0) {
    return (
      <>
        <Cabecalho titulo={TITULO}>{resumo.filter(Boolean).join(" ")}</Cabecalho>
        <main className="pagina pt-6 pb-12">
          <h2 className="titulo text-subtitulo text-realce">Nada novo para trazer</h2>
          <BotaoLink href="/jogos" className="mt-4">
            Voltar para Jogos
          </BotaoLink>
        </main>
      </>
    );
  }

  return (
    <>
      <Cabecalho titulo={TITULO}>{resumo.filter(Boolean).join(" ")}</Cabecalho>
      <main className="pagina pt-6">
        {semResposta > 0 && (
          <Aviso className="mb-6 max-w-prose">
            <p>
              A Steam não respondeu sobre {jogos(semResposta)}. Pode haver um platinado entre eles.
            </p>
            <Botao variante="apoio" onClick={aoLerDeNovo}>
              Ler de novo
            </Botao>
          </Aviso>
        )}

        <section aria-labelledby="titulo-completos">
          <h2 id="titulo-completos" className="titulo text-subtitulo text-realce">
            Com todas as conquistas
            {platinados.length > 0 && (
              <span className="font-normal text-suave"> · {platinados.length}</span>
            )}
          </h2>
          <p className="mt-1 mb-4 text-suave">
            {platinados.length === 0
              ? "Nenhum que já não esteja entre os seus platinados."
              : platinados.every((j) => j.marcado)
                ? "Já vêm marcados e entram como platinados."
                : "Entram como platinados. Confira os que não vieram marcados: há um de outro ano na coleção."}
          </p>
          {grade(platinados)}
        </section>

        {outros.length > 0 && (
          <section aria-labelledby="titulo-outros" className="mt-8 border-t border-linha pt-6">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 id="titulo-outros" className="titulo text-subtitulo text-realce">
                  Outros que você jogou
                  <span className="font-normal text-suave"> · {outros.length}</span>
                </h2>
                <p className="mt-1 text-suave">
                  Marque os que quer trazer para dar nota. Os mais jogados vêm primeiro.
                </p>
              </div>
              <div className="w-full sm:w-80">
                <CampoDeBusca
                  aria-label="Procurar nestes jogos"
                  placeholder="Procurar nestes jogos"
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                />
              </div>
            </div>
            <p role="status" className={achados.length ? "sr-only" : "text-suave"}>
              {procurado &&
                (achados.length ? jogos(achados.length) : `Nenhum jogo com “${busca.trim()}”.`)}
            </p>
            {grade(achados)}
          </section>
        )}

        <div className="mt-8">
          <OQueFica />
        </div>

        <div className="sticky bottom-0 z-10 mt-6 border-t border-linha bg-fundo py-3">
          {erro && <Aviso className="mb-3 font-semibold">{erro}</Aviso>}
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <p role="status">
              {escolhidos.size === 1 ? "1 escolhido" : `${escolhidos.size} escolhidos`}
            </p>
            <div className="flex gap-2">
              <BotaoLink variante="texto" href="/jogos">
                Cancelar
              </BotaoLink>
              <Botao
                variante="principal"
                disabled={ocupado || escolhidos.size === 0}
                onClick={trazer}
              >
                {ocupado ? "Trazendo…" : `Trazer ${jogos(escolhidos.size)}`}
              </Botao>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}

function tempo(minutos: number) {
  const horas = Math.round(minutos / 60);
  if (horas === 0) return "menos de 1 hora";
  return horas === 1 ? "1 hora" : `${horas.toLocaleString("pt-BR")} horas`;
}

function Cartao({
  jogo,
  escolhido,
  aoTrocar,
}: {
  jogo: JogoParaTrazer;
  escolhido: boolean;
  aoTrocar: () => void;
}) {
  const { codigo, titulo, ano, capaUrl, minutos, conquistas, platinado, semResposta } = jogo;
  const situacao = semResposta
    ? "Conquistas sem resposta"
    : platinado
      ? "Todas as conquistas"
      : conquistas
        ? `${conquistas.feitas} de ${conquistas.total} conquistas`
        : "Sem conquistas";
  return (
    <label
      className={`relative block h-full cursor-pointer cartao transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-texto sobre:bg-elevada ${escolhido ? "marcada" : ""}`}
    >
      <Capa comSelo item={{ titulo, tipo: "jogo", nota: null, completou100: platinado, capaUrl }} />
      <MarcacaoNaCapa
        checked={escolhido}
        onChange={aoTrocar}
        aria-label={titulo}
        aria-describedby={`steam-${codigo}`}
      />
      <span className="block p-3">
        <span className="block font-semibold break-words">{titulo}</span>
        <span id={`steam-${codigo}`} className="block text-detalhe text-suave">
          <span className="block">{[ano, tempo(minutos)].filter(Boolean).join(", ")}</span>
          <span className="block">{situacao}</span>
          {jogo.recado && <span className="block text-texto">{jogo.recado}</span>}
        </span>
      </span>
    </label>
  );
}
