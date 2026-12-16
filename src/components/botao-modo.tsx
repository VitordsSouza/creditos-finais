"use client";

import { useModo } from "@/lib/tema";
import { Botao } from "./botao";

export function BotaoModo() {
  const { modo, alternar } = useModo();
  return (
    <Botao variante="texto" onClick={alternar}>
      {modo === "escuro" ? "Modo claro" : "Modo escuro"}
    </Botao>
  );
}
