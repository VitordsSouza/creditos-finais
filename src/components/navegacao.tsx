"use client";

import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { LinkDePagina } from "./botao";

const PAGINAS = [
  { href: "/", nome: "Filmes e séries" },
  { href: "/jogos", nome: "Jogos" },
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
      atual={
        endereco === href
          ? "page"
          : href !== "/" && endereco?.startsWith(`${href}/`)
            ? "true"
            : undefined
      }
    >
      {nome}
    </LinkDePagina>
  ));
}
