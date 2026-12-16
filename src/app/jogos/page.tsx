import type { Metadata } from "next";
import { PaginaDaSecao } from "@/components/pagina-da-secao";

export const metadata: Metadata = { title: "Jogos" };

export default function Jogos() {
  return <PaginaDaSecao secao="jogos" />;
}
