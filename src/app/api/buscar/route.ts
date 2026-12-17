import type { NextRequest } from "next/server";
import { ErroDeBusca, type RespostaBusca } from "@/lib/busca";
import { TIPOS, type Tipo } from "@/lib/dominio";
import { buscarNoCatalogo } from "@/lib/catalogo";
import { buscarNoIgdb } from "@/lib/igdb";
import { buscarNoTmdb, temTmdb } from "@/lib/tmdb";

const responder = (corpo: RespostaBusca, status = 200) => Response.json(corpo, { status });

async function buscar(tipo: Tipo, texto: string) {
  if (tipo === "jogo") return buscarNoIgdb(texto);
  const doCatalogo = buscarNoCatalogo(tipo, texto);
  if (doCatalogo) return doCatalogo;
  if (temTmdb()) return buscarNoTmdb(tipo, texto);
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
    return responder({ resultados: await buscar(tipo, texto) });
  } catch (e) {
    if (e instanceof ErroDeBusca) return responder({ erro: e.message }, 502);
    throw e;
  }
}
