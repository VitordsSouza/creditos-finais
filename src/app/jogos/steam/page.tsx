import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { Cabecalho } from "@/components/cabecalho";
import { LigarSteam, TrazerDaSteam } from "@/components/trazer-da-steam";
import { temSteam } from "@/lib/steam";

export const metadata: Metadata = { title: "Trazer da Steam" };

export default function PaginaDaSteam() {
  return (
    <Suspense fallback={<Cabecalho titulo="Trazer da Steam">Carregando…</Cabecalho>}>
      <Conteudo />
    </Suspense>
  );
}

async function Conteudo() {
  // As chaves são lidas quando a página abre, e não quando o app é montado.
  await connection();
  return temSteam() ? <TrazerDaSteam /> : <LigarSteam />;
}
