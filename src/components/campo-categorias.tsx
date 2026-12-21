"use client";

import { useRef } from "react";
import { flushSync } from "react-dom";
import {
  COR_DA_CATEGORIA,
  MAXIMO_DE_CATEGORIAS,
  MAXIMO_DO_NOME,
  MINIMO_DE_CATEGORIAS,
  type Categoria,
  type Posicoes,
} from "@/lib/dominio";
import { Botao } from "./botao";
import { Entrada, type ErroDeCampo } from "./campo";

/** Uma categoria em edição. Sem código, ainda não foi salva. */
export type Linha = { chave: string; codigo?: string; nome: string };

/** As categorias de uma tier list: escrever o nome, mudar a ordem, remover e adicionar. */
export function CampoCategorias({
  linhas,
  aoMudar,
  originais,
  posicoes,
  erro,
}: {
  linhas: Linha[];
  aoMudar: (linhas: Linha[]) => void;
  originais: Categoria[];
  posicoes: Posicoes;
  erro?: ErroDeCampo;
}) {
  const caixa = useRef<HTMLFieldSetElement>(null);
  const semLugar = originais
    .filter((o) => !linhas.some((l) => l.codigo === o.codigo))
    .reduce((soma, o) => soma + (posicoes[o.codigo]?.length ?? 0), 0);

  /** Muda e leva o foco ao nome de uma linha, porque o botão usado pode ter sumido ou desligado. */
  function mudar(novas: Linha[], foco: number) {
    flushSync(() => aoMudar(novas));
    caixa.current?.querySelectorAll("input")[foco]?.focus();
  }

  function trocar(i: number, passo: -1 | 1) {
    const novas = [...linhas];
    [novas[i], novas[i + passo]] = [novas[i + passo], novas[i]];
    const naPonta = i + passo === 0 || i + passo === linhas.length - 1;
    // Longe da ponta, o foco segue no botão, para subir ou descer várias vezes.
    if (naPonta) mudar(novas, i + passo);
    else aoMudar(novas);
  }

  return (
    <fieldset ref={caixa}>
      <legend>Categorias, da melhor para a pior</legend>
      <ol className="mt-1 grid gap-2">
        {linhas.map(({ chave, nome }, i) => {
          const campo = `categoria-${chave}`;
          const recusado = erro?.campo === campo;
          const qual = nome.trim() || `categoria ${i + 1}`;
          return (
            <li key={chave}>
              <div className="flex items-center gap-1">
                <span
                  aria-hidden
                  className="mr-1 h-11 w-3 shrink-0 rounded-canto"
                  style={{ background: COR_DA_CATEGORIA[i] }}
                />
                <span className="min-w-0 flex-1">
                  <Entrada
                    aria-label={`Nome da categoria ${i + 1}`}
                    aria-invalid={recusado || undefined}
                    aria-describedby={recusado ? `${campo}-erro` : undefined}
                    name={campo}
                    value={nome}
                    onChange={(e) =>
                      aoMudar(linhas.map((l, n) => (n === i ? { ...l, nome: e.target.value } : l)))
                    }
                    required
                    pattern=".*\S.*"
                    maxLength={MAXIMO_DO_NOME}
                    data-erro="Escreva um nome ou remova a categoria."
                    autoComplete="off"
                  />
                </span>
                <BotaoDaLinha
                  rotulo={`Subir ${qual}`}
                  disabled={i === 0}
                  onClick={() => trocar(i, -1)}
                >
                  ↑
                </BotaoDaLinha>
                <BotaoDaLinha
                  rotulo={`Descer ${qual}`}
                  disabled={i === linhas.length - 1}
                  onClick={() => trocar(i, 1)}
                >
                  ↓
                </BotaoDaLinha>
                <BotaoDaLinha
                  rotulo={`Remover ${qual}`}
                  disabled={linhas.length <= MINIMO_DE_CATEGORIAS}
                  onClick={() =>
                    mudar(
                      linhas.filter((_, n) => n !== i),
                      Math.min(i, linhas.length - 2),
                    )
                  }
                >
                  ✕
                </BotaoDaLinha>
              </div>
              {recusado && (
                <p id={`${campo}-erro`} role="alert" className="mt-1 text-detalhe font-semibold">
                  {erro.texto}
                </p>
              )}
            </li>
          );
        })}
      </ol>
      <Botao
        className="mt-3"
        disabled={linhas.length >= MAXIMO_DE_CATEGORIAS}
        onClick={() => mudar([...linhas, { chave: crypto.randomUUID(), nome: "" }], linhas.length)}
      >
        Adicionar categoria
      </Botao>
      <p className="mt-2 text-detalhe text-suave">
        De {MINIMO_DE_CATEGORIAS} a {MAXIMO_DE_CATEGORIAS} categorias. A cor segue a ordem.
      </p>
      <p role="status" className="mt-2 font-semibold empty:hidden">
        {semLugar > 0 &&
          `Ao salvar, ${semLugar === 1 ? "1 item volta" : `${semLugar} itens voltam`} para “Não classificados”.`}
      </p>
    </fieldset>
  );
}

function BotaoDaLinha({
  rotulo,
  children,
  ...resto
}: {
  rotulo: string;
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Botao variante="texto" aria-label={rotulo} title={rotulo} {...resto}>
      {children}
    </Botao>
  );
}
