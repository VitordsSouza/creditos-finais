"use client";

import { useEffect, useSyncExternalStore } from "react";
import { baixarCatalogo } from "@/app/acoes";
import type { SituacaoDoCatalogo } from "./busca";

// O rodapé e a janela de adicionar mostram a mesma situação, então perguntam uma vez só.
let situacao: SituacaoDoCatalogo | undefined;
let proxima: ReturnType<typeof setTimeout> | undefined;
let pedindo = false;
const ouvintes = new Set<() => void>();

function mudar(nova: SituacaoDoCatalogo) {
  situacao = nova;
  ouvintes.forEach((o) => o());
}

async function atualizar() {
  if (pedindo) return;
  pedindo = true;
  clearTimeout(proxima);
  try {
    mudar((await (await fetch("/api/catalogo")).json()) as SituacaoDoCatalogo);
  } catch {
    // O servidor pode estar reiniciando. O que está na tela continua valendo.
  }
  pedindo = false;
  if (ouvintes.size && situacao && situacao.porcento !== null)
    proxima = setTimeout(atualizar, 1000);
}

/** Indefinido até a primeira resposta. Durante o download, se atualiza a cada segundo. */
export function useCatalogo() {
  useEffect(() => void atualizar(), []);
  return useSyncExternalStore(
    (ouvinte) => {
      ouvintes.add(ouvinte);
      return () => {
        ouvintes.delete(ouvinte);
      };
    },
    () => situacao,
    () => undefined,
  );
}

export async function pedirCatalogo() {
  if (!situacao) return;
  mudar({ ...situacao, porcento: 0, erro: null });
  try {
    await baixarCatalogo();
    await atualizar();
  } catch {
    mudar({
      ...situacao,
      porcento: null,
      erro: "Não foi possível começar. Confira se o servidor do app está rodando.",
    });
  }
}
