import { connection } from "next/server";
import { situacaoDoCatalogo } from "@/lib/catalogo";

export async function GET() {
  await connection();
  return Response.json(situacaoDoCatalogo());
}
