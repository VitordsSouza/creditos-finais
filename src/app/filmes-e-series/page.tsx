import type { Metadata } from "next";
import { PaginaDaSecao } from "@/components/pagina-da-secao";

export const metadata: Metadata = { title: "Filmes e séries" };

export default function FilmesESeries() {
  return <PaginaDaSecao secao="filmesESeries" />;
}
