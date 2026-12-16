"use client";

import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { ENDERECO_DA_SECAO } from "@/lib/dominio";
import { LinkDePagina } from "./botao";

const PAGINAS = [
  { href: ENDERECO_DA_SECAO.filmesESeries, nome: "Filmes e séries" },
  { href: ENDERECO_DA_SECAO.jogos, nome: "Jogos" },
  { href: "/tier-lists", nome: "Tier lists" },
];

/** Os links do topo. Enquanto o endereço não é conhecido, aparecem sem nenhum marcado. */
export function Navegacao() {
  return (
    <Suspense fallback={<Links />}>
      <LinksComAtual />
    </Suspense>
  );
}

function LinksComAtual() {
  return <Links endereco={usePathname()} />;
}

function Links({ endereco }: { endereco?: string }) {
  return PAGINAS.map(({ href, nome }) => (
    <LinkDePagina
      key={href}
      href={href}
      atual={endereco === href ? "page" : endereco?.startsWith(`${href}/`) ? "true" : undefined}
    >
      {nome}
    </LinkDePagina>
  ));
}
