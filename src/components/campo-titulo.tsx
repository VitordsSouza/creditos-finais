"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { Achado, RespostaBusca } from "@/lib/busca";
import type { Tipo } from "@/lib/dominio";
import { Entrada } from "./campo";
import { Capa } from "./capa";

const ESPERA = 350;
const FONTE: Record<Tipo, string> = { filme: "TMDB", serie: "TMDB", jogo: "IGDB" };

/** Campo de título que sugere filmes, séries e jogos enquanto a pessoa digita. */
export function CampoTitulo({
  tipo,
  valor,
  erro: erroDoCampo,
  aoMudar,
  aoEscolher,
}: {
  tipo: Tipo;
  valor: string;
  erro?: string;
  aoMudar: (titulo: string) => void;
  aoEscolher: (achado: Achado) => void;
}) {
  const id = useId();
  const caixa = useRef<HTMLDivElement>(null);
  // Só o que foi digitado agora dispara busca: abrir um item para editar, não.
  const [digitado, setDigitado] = useState("");
  const [resposta, setResposta] = useState<{ chave: string; tipo: Tipo; corpo: RespostaBusca }>();
  const [fechada, setFechada] = useState<string>();
  const [ativo, setAtivo] = useState(-1);

  const texto = digitado.trim();
  const busca = texto.length >= 2;
  // Muda com o texto e com o tipo: trocar de Filme para Série refaz a busca.
  const chave = `${tipo}:${texto}`;

  useEffect(() => {
    if (!busca) return;
    const controle = new AbortController();
    const espera = setTimeout(async () => {
      let corpo: RespostaBusca;
      try {
        const r = await fetch(`/api/buscar?${new URLSearchParams({ tipo, q: texto })}`, {
          signal: controle.signal,
        });
        corpo = await r.json();
      } catch {
        corpo = { erro: "A busca falhou. Confira se o servidor do app está rodando." };
      }
      if (controle.signal.aborted) return;
      setResposta({ chave, tipo, corpo });
      setAtivo(-1);
    }, ESPERA);
    return () => {
      clearTimeout(espera);
      controle.abort();
    };
  }, [busca, chave, tipo, texto]);

  // Enquanto a próxima resposta não chega, as sugestões anteriores ficam na tela.
  const corpo = busca && resposta?.tipo === tipo ? resposta.corpo : undefined;
  const achados = corpo && "resultados" in corpo ? corpo.resultados : [];
  const erro = corpo && "erro" in corpo ? corpo.erro : undefined;
  const buscando = busca && resposta?.chave !== chave;
  const aberta = fechada !== chave && achados.length > 0;

  useEffect(() => {
    if (!aberta) return;
    const aoTocar = (e: PointerEvent) => {
      if (!caixa.current?.contains(e.target as Node)) setFechada(chave);
    };
    document.addEventListener("pointerdown", aoTocar);
    return () => document.removeEventListener("pointerdown", aoTocar);
  }, [aberta, chave]);

  function escolher(achado: Achado) {
    setDigitado("");
    aoEscolher(achado);
  }

  function aoTeclar(e: React.KeyboardEvent) {
    if (!aberta) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const passo = e.key === "ArrowDown" ? 1 : -1;
      const inicio = ativo < 0 && passo < 0 ? 0 : ativo;
      const novo = (inicio + passo + achados.length) % achados.length;
      setAtivo(novo);
      document.getElementById(`${id}-${novo}`)?.scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter" && ativo >= 0) {
      e.preventDefault();
      escolher(achados[ativo]);
    } else if (e.key === "Escape") {
      // Fecha só as sugestões; sem isso o Esc fecharia a janela inteira.
      e.preventDefault();
      setFechada(chave);
    }
  }

  const aviso =
    erro ??
    (buscando
      ? `Buscando no ${FONTE[tipo]}…`
      : corpo && achados.length === 0
        ? `Nada encontrado no ${FONTE[tipo]}. Dá para preencher à mão.`
        : undefined);

  return (
    <div ref={caixa}>
      <Entrada
        rotulo="Título"
        erro={erroDoCampo}
        name="titulo"
        value={valor}
        onChange={(e) => {
          aoMudar(e.target.value);
          setDigitado(e.target.value);
        }}
        onFocus={() => setFechada(undefined)}
        onBlur={() => setFechada(chave)}
        onKeyDown={aoTeclar}
        required
        data-erro="Escreva o título."
        data-foco
        autoComplete="off"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={aberta}
        aria-controls={`${id}-lista`}
        aria-activedescendant={aberta && ativo >= 0 ? `${id}-${ativo}` : undefined}
      />

      {aberta && (
        <ul
          id={`${id}-lista`}
          role="listbox"
          aria-label={`Sugestões do ${FONTE[tipo]}`}
          className="absolute inset-x-0 top-full z-10 mt-1 max-h-80 overflow-y-auto rounded-canto border-2 border-texto bg-fundo"
        >
          {achados.map((a, i) => (
            <li
              key={a.vinculo.codigo}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === ativo}
              // Segura o foco no campo, para o toque não fechar a lista antes da escolha.
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => escolher(a)}
              className="flex cursor-pointer items-center gap-3 p-2 transition-colors aria-selected:bg-superficie sobre:bg-superficie apertado:bg-linha"
            >
              <span aria-hidden className="w-11 shrink-0">
                <Capa
                  item={{ titulo: a.titulo, tipo, capaUrl: a.miniatura, nota: null }}
                  compacta
                />
              </span>
              <span className="min-w-0">
                <span className="block font-semibold break-words">{a.titulo}</span>
                <span className="block text-detalhe text-suave">
                  {[a.ano, a.original].filter(Boolean).join(", ")}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}

      <p role="status" className="mt-1 text-detalhe text-suave empty:hidden">
        {aviso}
      </p>
    </div>
  );
}
