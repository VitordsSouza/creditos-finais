import type { NextRequest } from "next/server";
import { ErroDeBusca, type RespostaBusca } from "@/lib/busca";
import { TIPOS, type Tipo } from "@/lib/dominio";
import { buscarNoCatalogo } from "@/lib/catalogo";
import { buscarNoIgdb } from "@/lib/igdb";
import { buscarNoTmdb, temTmdb } from "@/lib/tmdb";

const responder = (corpo: RespostaBusca, status = 200) => Response.json(corpo, { status });

async function buscar(tipo: Tipo, texto: string): Promise<RespostaBusca> {
  if (tipo === "jogo") return { resultados: await buscarNoIgdb(texto) };
  // Com a chave, o TMDB vem primeiro: capa, sinopse e gêneros em português. O catálogo é a reserva.
  if (temTmdb()) {
    try {
      return { resultados: await buscarNoTmdb(tipo, texto) };
    } catch (e) {
      const reserva = e instanceof ErroDeBusca && buscarNoCatalogo(tipo, texto);
      if (!reserva) throw e;
      // "O TMDB não respondeu." ou "O TMDB recusou a chave.", sem o resto da frase.
      const motivo = e.message.split(".")[0];
      return { resultados: reserva, aviso: `${motivo}. Resultados do catálogo deste computador.` };
    }
  }
  const doCatalogo = buscarNoCatalogo(tipo, texto);
  if (doCatalogo) return { resultados: doCatalogo };
  throw new ErroDeBusca("A busca precisa do catálogo. Sem ele, dá para preencher à mão.");
}

// Passa pelo servidor para as chaves nunca chegarem ao navegador.
export async function GET(pedido: NextRequest) {
  const tipo = pedido.nextUrl.searchParams.get("tipo") as Tipo | null;
  const texto = pedido.nextUrl.searchParams.get("q")?.trim();
  if (!tipo || !TIPOS.includes(tipo) || !texto) {
    return responder({ erro: "Busca inválida." }, 400);
  }

  try {
    return responder(await buscar(tipo, texto));
  } catch (e) {
    if (e instanceof ErroDeBusca) return responder({ erro: e.message }, 502);
    throw e;
  }
}
