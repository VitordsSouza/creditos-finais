"use client";

import { useEffect, useRef } from "react";

/** Modal nativo: prende o foco e fecha com Esc. Montar = abrir. */
export function Janela({
  titulo,
  aoFechar,
  children,
}: {
  titulo: string;
  aoFechar: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const janela = ref.current;
    janela?.showModal();
    // O autoFocus do React roda antes do showModal, com a janela ainda fechada.
    janela?.querySelector<HTMLElement>("[data-foco]")?.focus();
    return () => janela?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={titulo}
      onCancel={(e) => {
        e.preventDefault();
        aoFechar();
      }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[min(34rem,calc(100vw-2rem))] overflow-y-auto rounded-[3px] border-3 border-double border-texto bg-fundo p-5 text-texto sm:p-6"
    >
      <div className="mb-5 flex items-center justify-between gap-4">
        <h2 className="titulo text-lg">{titulo}</h2>
        <button
          type="button"
          onClick={aoFechar}
          className="min-h-11 rounded-[2px] px-3 text-sm font-semibold text-suave hover:bg-superficie"
        >
          Fechar
        </button>
      </div>
      {children}
    </dialog>
  );
}
