import { connection } from "next/server";
import { getDb } from "@/db";
import { lerColecao } from "@/db/consultas";
import { ErroDeBusca } from "@/lib/busca";
import { separar, type NoticiaDaSteam } from "@/lib/jogos-da-steam";
import { lerSteam } from "@/lib/steam";

/** Uma linha por notícia: quantos jogos já foram consultados e, no fim, o resultado ou o erro. */
export async function GET() {
  await connection();
  // Quem sai da página não deixa a leitura correndo sozinha.
  const parar = new AbortController();
  const letras = new TextEncoder();
  const respostas = new ReadableStream({
    async start(saida) {
      const contar = (noticia: NoticiaDaSteam) => {
        if (!parar.signal.aborted) saida.enqueue(letras.encode(`${JSON.stringify(noticia)}\n`));
      };
      try {
        const jogos = await lerSteam(parar.signal, (feitos, total) => contar({ feitos, total }));
        contar({ pronto: separar(jogos, lerColecao(getDb())) });
      } catch (e) {
        const previsto = e instanceof ErroDeBusca;
        if (!previsto) console.error("Leitura da Steam:", e);
        contar({ erro: previsto ? e.message : "A leitura parou por um erro do app." });
      }
      if (!parar.signal.aborted) saida.close();
    },
    cancel: () => parar.abort(),
  });
  return new Response(respostas, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
  });
}
