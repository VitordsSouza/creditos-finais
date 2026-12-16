"use client";

import { useModo } from "@/lib/tema";

export function BotaoModo() {
  const { modo, alternar } = useModo();
  return (
    <button
      type="button"
      onClick={alternar}
      className="min-h-11 text-sm font-medium underline-offset-4 hover:underline"
    >
      {modo === "escuro" ? "Modo claro" : "Modo escuro"}
    </button>
  );
}
