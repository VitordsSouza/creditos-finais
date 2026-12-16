"use client";

import { useRef } from "react";
import {
  aoMeioPonto,
  ERRO_DA_NOTA,
  escreverNota,
  lerNota,
  notaPelaTecla,
  PADRAO_DA_NOTA,
} from "@/lib/nota";
import { Entrada, Regua } from "./campo";

// No campo, as teclas para os lados continuam andando pelo texto.
const TECLAS_DO_CAMPO = ["ArrowUp", "ArrowDown", "PageUp", "PageDown"];

/** A nota, para escrever ou escolher na régua. O valor é o texto do campo: vazio é sem nota. */
export function CampoNota({
  valor,
  erro,
  aoMudar,
}: {
  valor: string;
  erro?: string;
  aoMudar: (valor: string) => void;
}) {
  const lida = lerNota(valor);
  const nota = lida ?? null;
  const comMouse = useRef(false);

  function aoTeclar(e: React.KeyboardEvent) {
    const nova = notaPelaTecla(e.key, nota);
    if (nova === undefined || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    aoMudar(escreverNota(nova));
  }

  return (
    <div className="grid grid-cols-[6rem_1fr] items-start gap-x-4">
      <Entrada
        nota
        rotulo="Nota"
        erro={erro}
        name="nota"
        inputMode="decimal"
        pattern={PADRAO_DA_NOTA}
        data-erro={ERRO_DA_NOTA}
        autoComplete="off"
        placeholder="–"
        value={valor}
        onChange={(e) => aoMudar(e.target.value)}
        onKeyDown={(e) => {
          // Com algo escrito que não é uma nota, não há de onde partir.
          if (TECLAS_DO_CAMPO.includes(e.key) && lida !== undefined) aoTeclar(e);
        }}
      />
      <Regua
        aria-label="Ajustar nota"
        nota={nota}
        onKeyDown={aoTeclar}
        onPointerDown={() => {
          comMouse.current = true;
        }}
        onPointerUp={() => {
          comMouse.current = false;
        }}
        onPointerCancel={() => {
          comMouse.current = false;
        }}
        onChange={(e) => {
          const nova = Number(e.target.value);
          aoMudar(escreverNota(comMouse.current ? aoMeioPonto(nova) : nova));
        }}
        // Sem nota a régua já está no 0, então clicar ali não conta como mudança.
        onClick={(e) => {
          if (nota === null) aoMudar(escreverNota(aoMeioPonto(Number(e.currentTarget.value))));
        }}
      />
    </div>
  );
}
