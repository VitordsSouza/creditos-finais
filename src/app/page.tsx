import type { Metadata } from "next";
import { PaginaDaSecao } from "@/components/pagina-da-secao";

export const metadata: Metadata = { title: { absolute: "Filmes e séries | Créditos Finais" } };

export default function FilmesESeries() {
  return <PaginaDaSecao secao="filmesESeries" />;
}
