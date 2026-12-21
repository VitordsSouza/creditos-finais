"use client";

import { useState } from "react";
import { Aviso } from "@/components/aviso";
import { Botao, BotaoLink, BotaoNota, Filtro, Seta } from "@/components/botao";
import {
  AreaDeTexto,
  Entrada,
  Marcacao,
  MarcacaoNaCapa,
  Opcao,
  Regua,
  Selecao,
} from "@/components/campo";
import { Capa, CapaEscolhivel } from "@/components/capa";
import { Janela } from "@/components/janela";
import { MiniaturaDaLista } from "@/components/miniatura-da-lista";
import { BotaoTier, Nota, Selo100, SeloTier } from "@/components/selo";
import type { ResumoLista } from "@/db/consultas";
import { CATEGORIAS_INICIAIS, COR_DA_CATEGORIA, type Tipo } from "@/lib/dominio";

const LETRAS = [
  ["Destaque, 36", "titulo text-faixa", "Breaking Bad"],
  ["Título, 24", "titulo text-titulo", "Jogos que platinei"],
  ["Subtítulo, 18", "titulo text-subtitulo", "Duna: Parte 2"],
  ["Campo, 16", "text-entrada", "O que se escreve no formulário"],
  ["Texto, 14", "text-corpo", "Texto corrido e botões"],
  ["Detalhe, 13", "text-detalhe text-suave", "Filme de 2024"],
];

const ESPACOS = [
  [4, "size-1"],
  [8, "size-2"],
  [12, "size-3"],
  [16, "size-4"],
  [24, "size-6"],
  [32, "size-8"],
  [48, "size-12"],
] as const;

const CORES = [
  ["bg-fundo", "Fundo", "Página"],
  ["bg-superficie", "Superfície", "Cartões e quadro"],
  ["bg-elevada", "Elevada", "Mouse em cima"],
  ["bg-linha", "Linha", "Divisórias, apertado"],
  ["bg-suave", "Suave", "Texto de apoio"],
  ["bg-texto", "Texto", "Texto"],
  ["bg-secundaria", "Marrom", "Ação principal e séries"],
  ["bg-destaque", "Areia", "Realce e filmes"],
];

const ESTADOS = [
  ["Normal", undefined],
  ["Mouse em cima", "sobre"],
  ["Apertado", "apertado"],
  ["Teclado", "foco"],
] as const;

const item = (id: number, titulo: string, tipo: Tipo, nota: number | null) => ({
  id,
  titulo,
  tipo,
  nota,
  capaUrl: null,
});
const DUNA = item(1, "Duna: Parte 2", "filme", 8.5);
const DARK = item(2, "Dark", "serie", 9);
const CELESTE = item(3, "Celeste", "jogo", 10);

const LISTA: ResumoLista = {
  id: 0,
  nome: "Tudo que terminei",
  filtro: "tudo",
  categorias: CATEGORIAS_INICIAIS,
  total: 4,
  porTier: {
    S: [CELESTE],
    A: [DUNA, DARK],
    B: [],
    C: [],
    D: [],
    E: [],
    F: [],
  },
};

export function Vitrine() {
  const [aberta, setAberta] = useState(false);

  return (
    <div className="grid gap-8">
      <Parte nome="Letras">
        <dl className="grid grid-cols-[6rem_1fr] items-baseline gap-x-4 gap-y-2">
          {LETRAS.map(([nome, classe, exemplo]) => (
            <div key={nome} className="contents">
              <dt className="text-detalhe text-suave">{nome}</dt>
              <dd className={classe}>{exemplo}</dd>
            </div>
          ))}
        </dl>
      </Parte>

      <Parte nome="Espaços">
        <ul className="flex flex-wrap items-end gap-4">
          {ESPACOS.map(([valor, classe]) => (
            <li key={valor} className="grid justify-items-center gap-1 text-detalhe text-suave">
              <span className={`${classe} bg-secundaria`} />
              {valor}
            </li>
          ))}
        </ul>
      </Parte>

      <Parte nome="Cores">
        <ul className="grid grid-cols-3 gap-4 sm:grid-cols-4">
          {CORES.map(([classe, nome, uso]) => (
            <li key={nome}>
              <span className={`block h-11 rounded-canto border border-suave ${classe}`} />
              <span className="mt-1 block font-semibold">{nome}</span>
              <span className="block text-detalhe text-suave">{uso}</span>
            </li>
          ))}
        </ul>
      </Parte>

      <Parte nome="Molduras">
        <ul className="grid gap-4 sm:grid-cols-3">
          <li className="rounded-canto border border-suave p-4">
            <Legenda nome="Simples, 1" uso="Campos e botões" />
          </li>
          <li className="rounded-canto border-2 border-texto p-4">
            <Legenda nome="Forte, 2" uso="Avisos, erros e o que está marcado" />
          </li>
          <li className="cartao p-4">
            <Legenda nome="Cartão, canto 10" uso="Janela, ficha, itens e quadro" />
          </li>
        </ul>
      </Parte>

      <Parte nome="Botões">
        <div className="grid gap-4">
          {(["principal", "contorno", "texto", "link", "apoio"] as const).map((variante) => (
            <ul key={variante} className="flex flex-wrap gap-4">
              {ESTADOS.map(([nome, estado]) => (
                <li key={nome}>
                  <Botao variante={variante} data-estado={estado}>
                    {nome}
                  </Botao>
                </li>
              ))}
              <li>
                <Botao variante={variante} disabled>
                  Desligado
                </Botao>
              </li>
            </ul>
          ))}
          <p>
            <BotaoLink href="/">Botão que é um link</BotaoLink>
          </p>
        </div>
      </Parte>

      <Parte nome="Filtros">
        <div className="flex flex-wrap gap-2">
          {ESTADOS.map(([nome, estado], i) => (
            <Filtro key={nome} nome={nome} total={i} ligado={false} data-estado={estado} />
          ))}
          <Filtro nome="Escolhido" total={12} ligado />
        </div>
      </Parte>

      <Parte nome="Nota">
        <div className="flex flex-wrap items-center gap-6">
          <Nota nota={9.6} grande />
          <Nota nota={8.5} />
          <Nota nota={null} />
        </div>
        <div data-modo="claro" className="mt-4 grid grid-cols-6 gap-2 bg-destaque p-4 text-texto">
          {[4, 5, 6, 7, 8, 9].map((v) => (
            <BotaoNota key={v} valor={v} nota={8} />
          ))}
        </div>
        <div className="relative mt-4 h-16 bg-secundaria">
          <Seta lado="antes" aria-label="Seta para trás" />
          <Seta lado="depois" aria-label="Seta para a frente" />
        </div>
      </Parte>

      <Parte nome="Campos">
        <div className="grid gap-4 sm:grid-cols-2">
          {ESTADOS.filter(([, estado]) => estado !== "apertado").map(([nome, estado]) => (
            <Entrada key={nome} rotulo={nome} defaultValue="Celeste" data-estado={estado} />
          ))}
          <Entrada rotulo="Com erro" defaultValue="98" erro="O ano precisa ter 4 dígitos." />
          <Entrada rotulo="Desligado" defaultValue="Celeste" disabled />
          <Entrada rotulo="Vazio" placeholder="https://" />
          <Entrada rotulo="Data" type="date" />
          <Selecao rotulo="Seleção">
            <option>Filmes, séries e jogos</option>
            <option>Só jogos</option>
          </Selecao>
          <Selecao aria-label="Filtro em uso" ligada>
            <option>Nota 9 ou mais</option>
          </Selecao>
          <AreaDeTexto rotulo="Texto longo" rows={2} defaultValue="Revi no cinema." />
          <div className="grid grid-cols-[6rem_1fr] items-start gap-x-4">
            <Entrada
              nota
              rotulo="Nota"
              defaultValue="12"
              erro="A nota vai de 0 a 10, com uma casa depois da vírgula."
            />
            <Regua aria-label="Ajustar nota" nota={10} readOnly />
          </div>
        </div>
      </Parte>

      <Parte nome="Régua da nota">
        <Regua aria-label="Com nota" nota={8.5} readOnly />
        <Regua aria-label="Sem nota" nota={null} readOnly />
      </Parte>

      <Parte nome="Opções">
        <div className="grid grid-cols-3 gap-2">
          {ESTADOS.map(([nome, estado]) => (
            <Opcao key={nome} nome={nome} data-estado={estado} />
          ))}
          <Opcao nome="Escolhida" checked readOnly />
          <Opcao nome="Desligada" disabled />
        </div>
        <div className="mt-3 flex flex-wrap gap-6">
          <Marcacao rotulo="Desmarcada" />
          <Marcacao rotulo="Marcada" defaultChecked />
          <Marcacao rotulo="Desligada" disabled />
          <span className="relative block size-11">
            <MarcacaoNaCapa aria-label="No canto de uma capa" defaultChecked />
          </span>
        </div>
      </Parte>

      <Parte nome="Capas">
        <ul className="grid grid-cols-3 gap-x-4 gap-y-6 sm:grid-cols-5">
          {ESTADOS.map(([nome, estado], i) => (
            <CapaDeExemplo
              key={nome}
              nome={nome}
              estado={estado}
              item={[DUNA, DARK, CELESTE][i % 3]}
            />
          ))}
          <CapaDeExemplo nome="Escolhida" item={CELESTE} escolhida />
        </ul>
        <div className="mt-6 flex items-center gap-4">
          <div className="w-16">
            <Capa item={DUNA} compacta comNota />
          </div>
          <Selo100 />
          <p className="text-detalhe text-suave">
            Na tier list, com a nota, e o selo de jogo platinado.
          </p>
        </div>
      </Parte>

      <Parte nome="Tiers">
        <div className="grid grid-cols-7 gap-1">
          {CATEGORIAS_INICIAIS.map(({ codigo, nome }, i) => (
            <BotaoTier
              key={codigo}
              nome={nome}
              cor={COR_DA_CATEGORIA[i]}
              ligado={i === 0}
              data-estado={ESTADOS[i]?.[1]}
            />
          ))}
        </div>
        <p className="mt-3 flex items-center gap-2">
          <SeloTier nome="A" cor={COR_DA_CATEGORIA[1]} tamanho="pequeno" /> S está escolhido; A, com
          o mouse em cima; B, apertado; C, no teclado.
        </p>
        <MiniaturaDaLista lista={LISTA} />
      </Parte>

      <Parte nome="Aviso e janela">
        <Aviso className="font-semibold">
          Não foi possível salvar. Confira se o servidor do app está rodando.
        </Aviso>
        <Botao onClick={() => setAberta(true)} className="mt-4">
          Abrir janela
        </Botao>
        {aberta && (
          <Janela titulo="Janela de exemplo" aoFechar={() => setAberta(false)}>
            <p>Fecha com Esc ou com o botão.</p>
          </Janela>
        )}
      </Parte>
    </div>
  );
}

function Parte({ nome, children }: { nome: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="mb-3 titulo text-subtitulo">{nome}</h2>
      {children}
    </div>
  );
}

function Legenda({ nome, uso }: { nome: string; uso: string }) {
  return (
    <>
      <span className="block font-semibold">{nome}</span>
      <span className="block text-detalhe text-suave">{uso}</span>
    </>
  );
}

function CapaDeExemplo({
  nome,
  estado,
  item,
  escolhida = false,
}: {
  nome: string;
  estado?: string;
  item: typeof DUNA;
  escolhida?: boolean;
}) {
  return (
    <li>
      <button type="button" data-estado={estado} className="group block w-full text-left">
        <CapaEscolhivel escolhida={escolhida}>
          <Capa item={{ ...item, id: undefined }} />
        </CapaEscolhivel>
        <span className="mt-2 block text-detalhe text-suave">{nome}</span>
      </button>
    </li>
  );
}
