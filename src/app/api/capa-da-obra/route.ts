import type { NextRequest } from "next/server";
import { acharCapa } from "@/lib/capa-da-obra";

// Recebe só o código do IMDb, então não serve para pedir outros endereços através do app.
export async function GET(pedido: NextRequest) {
  const codigo = pedido.nextUrl.searchParams.get("codigo") ?? "";
  return Response.json({ capaUrl: await acharCapa(codigo) });
}
