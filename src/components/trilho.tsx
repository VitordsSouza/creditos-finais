"use client";

import { useEffect, useRef, useState } from "react";
import { Seta } from "./botao";

/** Uma fileira que desliza com as setas, o dedo ou o teclado. As setas só aparecem quando há mais. */
export function Trilho({ nome, children }: { nome: string; children: React.ReactNode }) {
  const trilho = useRef<HTMLUListElement>(null);
  const [falta, setFalta] = useState({ antes: false, depois: false });

  useEffect(() => {
    const lista = trilho.current!;
    const medir = () =>
      setFalta({
        antes: lista.scrollLeft > 8,
        depois: lista.scrollLeft + lista.clientWidth < lista.scrollWidth - 8,
      });
    const observador = new ResizeObserver(medir);
    observador.observe(lista);
    lista.addEventListener("scroll", medir, { passive: true });
    return () => {
      observador.disconnect();
      lista.removeEventListener("scroll", medir);
    };
    // Um item a mais muda o conteúdo sem mudar o tamanho da fileira, então mede de novo.
  }, [children]);

  function andar(passo: -1 | 1) {
    const lista = trilho.current!;
    const parado = matchMedia("(prefers-reduced-motion: reduce)").matches;
    lista.scrollBy({
      left: passo * lista.clientWidth * 0.8,
      behavior: parado ? "auto" : "smooth",
    });
  }

  return (
    <div className="relative">
      {/* A folga de 4 deixa o contorno do foco aparecer inteiro. O "relative" faz a fileira recortar
          também os textos só para leitor de tela, que senão alargam a página. */}
      <ul ref={trilho} className="relative trilho -m-1 scroll-px-1 gap-4 p-1">
        {children}
      </ul>
      {falta.antes && (
        <Seta
          lado="antes"
          aria-label={`${nome}: anteriores`}
          className="top-1/3"
          onClick={() => andar(-1)}
        />
      )}
      {falta.depois && (
        <Seta
          lado="depois"
          aria-label={`${nome}: próximos`}
          className="top-1/3"
          onClick={() => andar(1)}
        />
      )}
    </div>
  );
}
