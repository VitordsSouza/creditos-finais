import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Vitrine } from "./vitrine";

export const metadata: Metadata = { title: "Sistema visual" };

/** Todos os componentes, em todos os estados e nos dois modos. Só existe com npm run dev. */
export default function Sistema() {
  if (process.env.NODE_ENV !== "development") notFound();

  return (
    <main className="pagina py-8">
      <h1 className="titulo text-titulo">Sistema visual</h1>
      <p className="mt-1 max-w-prose text-suave">
        As telas usam só o que está aqui. Para mudar um componente, mude em src/components e confira
        nesta página.
      </p>
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        {(["claro", "escuro"] as const).map((modo) => (
          <section
            key={modo}
            data-modo={modo}
            aria-label={`Modo ${modo}`}
            className="min-w-0 rounded-cartao border border-linha bg-fundo p-6 text-texto"
          >
            <Vitrine />
          </section>
        ))}
      </div>
    </main>
  );
}
