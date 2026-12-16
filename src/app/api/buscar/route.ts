import type { NextRequest } from "next/server";
import { ErroDeBusca, type RespostaBusca } from "@/lib/busca";
import { TIPOS, type Tipo } from "@/lib/dominio";
import { buscarNoIgdb } from "@/lib/igdb";
import { buscarNoTmdb } from "@/lib/tmdb";

const responder = (corpo: RespostaBusca, status = 200) => Response.json(corpo, { status });

// Passa pelo servidor para as chaves nunca chegarem ao navegador.
export async function GET(pedido: NextRequest) {
  const tipo = pedido.nextUrl.searchParams.get("tipo") as Tipo | null;
  const texto = pedido.nextUrl.searchParams.get("q")?.trim();
  if (!tipo || !TIPOS.includes(tipo) || !texto) {
    return responder({ erro: "Busca inválida." }, 400);
  }

  try {
    const resultados = await (tipo === "jogo" ? buscarNoIgdb(texto) : buscarNoTmdb(tipo, texto));
    return responder({ resultados });
  } catch (e) {
    if (e instanceof ErroDeBusca) return responder({ erro: e.message }, 502);
    throw e;
  }
}
