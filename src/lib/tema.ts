"use client";

import { useSyncExternalStore } from "react";

const ouvintes = new Set<() => void>();

function assinar(ouvinte: () => void) {
  ouvintes.add(ouvinte);
  return () => {
    ouvintes.delete(ouvinte);
  };
}

export function useModo() {
  const modo = useSyncExternalStore(
    assinar,
    () => document.documentElement.dataset.modo ?? "escuro",
    () => "escuro",
  );

  function alternar() {
    const novo = modo === "escuro" ? "claro" : "escuro";
    document.documentElement.dataset.modo = novo;
    try {
      localStorage.setItem("modo", novo);
    } catch {
      // Sem localStorage a escolha vale só até recarregar.
    }
    ouvintes.forEach((o) => o());
  }

  return { modo, alternar };
}
