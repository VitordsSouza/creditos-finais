import { BotaoLink } from "@/components/botao";

export default function NaoEncontrada() {
  return (
    <main className="pagina py-12">
      <h1 className="titulo text-titulo">Esta página não existe</h1>
      <p className="mt-2 text-suave">A tier list pode ter sido excluída.</p>
      <BotaoLink href="/" variante="principal" className="mt-6">
        Voltar para a coleção
      </BotaoLink>
    </main>
  );
}
