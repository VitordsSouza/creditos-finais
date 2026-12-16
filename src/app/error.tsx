"use client";

import { useEffect } from "react";
import { Botao, BotaoLink } from "@/components/botao";

export default function Falha({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="pagina py-12">
      <h1 className="titulo text-titulo">Esta página não abriu</h1>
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
        <Botao variante="principal" onClick={() => retry()}>
          Tentar de novo
        </Botao>
        <BotaoLink href="/">Voltar para a coleção</BotaoLink>
      </div>
    </main>
  );
}
