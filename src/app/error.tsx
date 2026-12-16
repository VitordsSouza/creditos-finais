"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function Falha({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <h1 className="titulo text-2xl">Esta página não abriu</h1>
      <div className="mt-2 grid max-w-prose gap-2 text-pretty text-suave">
        <p>
          Confira se o app ainda está rodando no terminal e tente de novo. Se continuar, o motivo
          aparece lá.
        </p>
        <p>
          Se o problema for a coleção, feche o app e rode{" "}
          <code className="font-semibold text-texto">npm run restaurar</code> para voltar a uma
          cópia de segurança.
        </p>
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => retry()}
          className="botao bg-secundaria text-sobre-secundaria outline-texto"
        >
          Tentar de novo
        </button>
        <Link href="/" className="botao border border-suave">
          Voltar para a coleção
        </Link>
      </div>
    </main>
  );
}
