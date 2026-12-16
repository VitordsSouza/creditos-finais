import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { pastaDeCapas } from "@/db/arquivo";
import { itens } from "@/db/schema";
import { obterCapa } from "@/lib/capas";

// Recebe só o número do item: o link sai do banco, e ninguém usa o app para baixar outra coisa.
export async function GET(_pedido: Request, { params }: RouteContext<"/api/capas/[id]">) {
  const id = Number((await params).id);
  const item = getDb().select({ capaUrl: itens.capaUrl }).from(itens).where(eq(itens.id, id)).get();
  const capa = item?.capaUrl ? await obterCapa(pastaDeCapas(), item.capaUrl) : null;
  if (!capa) return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });

  return new Response(new Uint8Array(capa.imagem), {
    headers: {
      "Content-Type": capa.formato,
      "Cache-Control": "private, max-age=86400",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
