import { BotaoLink } from "@/components/botao";

export default function NaoEncontrada() {
  return (
    <main className="pagina py-12">
      <h1 className="titulo text-titulo">Esta página não existe</h1>
      <p className="mt-2 text-suave">O item ou a tier list pode ter sido excluído.</p>
      <BotaoLink href="/" className="mt-6">
        Ir para o início
      </BotaoLink>
    </main>
  );
}
