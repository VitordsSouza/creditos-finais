import Link from "next/link";

export default function NaoEncontrada() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <h1 className="titulo text-2xl">Esta página não existe</h1>
      <p className="mt-2 text-suave">A tier list pode ter sido excluída.</p>
      <Link href="/" className="botao mt-6 bg-secundaria text-sobre-secundaria">
        Voltar para a coleção
      </Link>
    </main>
  );
}
