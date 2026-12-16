"use client";

import { useSyncExternalStore } from "react";
import type { Excluido } from "@/app/acoes";

// Só a última exclusão pode ser desfeita. Vive na memória da página: recarregar a torna definitiva.
let ultima: Excluido | null = null;
const ouvintes = new Set<() => void>();

export function guardarExclusao(excluido: Excluido | null) {
  ultima = excluido;
  ouvintes.forEach((o) => o());
}

export function useExclusao() {
  return useSyncExternalStore(
    (ouvinte) => {
      ouvintes.add(ouvinte);
      return () => {
        ouvintes.delete(ouvinte);
      };
    },
    () => ultima,
    () => null,
  );
}
