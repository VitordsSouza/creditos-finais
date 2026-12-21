"use client";

import { useLayoutEffect, useRef } from "react";
import { Botao } from "./botao";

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

  // Com useEffect, a janela já teria saído da página ao fechar, e o foco não voltaria a quem o tinha.
  useLayoutEffect(() => {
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
      // Esc duas vezes seguidas faria o navegador fechar sem avisar. Tratado aqui, isso não acontece.
      onKeyDown={(e) => {
        if (e.key !== "Escape" || e.defaultPrevented) return;
        e.preventDefault();
        aoFechar();
      }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[min(34rem,calc(100vw-2rem))] overflow-y-auto cartao border border-linha p-4 text-texto sm:p-6"
    >
      <div className="mb-6 flex items-center justify-between gap-4">
        <h2 className="titulo text-subtitulo">{titulo}</h2>
        <Botao variante="texto" onClick={aoFechar}>
          Fechar
        </Botao>
      </div>
      {children}
    </dialog>
  );
}
