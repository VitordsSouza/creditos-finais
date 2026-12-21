"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import type { Item } from "@/db/schema";
import { enderecoDoItem, formatarNota, NOME_TIPO } from "@/lib/dominio";
import { simplificar } from "@/lib/repetidos";
import { pedirAdicionar } from "@/lib/pedido-de-adicionar";
import { Botao } from "./botao";
import { CampoDeBusca } from "./campo";
import { Capa } from "./capa";

const MAXIMO = 8;

/** Procura pelo título, sem ligar para acento, maiúscula ou pontuação, e abre a ficha escolhida. */
export function BuscaNaColecao({ itens }: { itens: Item[] }) {
  const [texto, setTexto] = useState("");
  const [aberta, setAberta] = useState(false);
  const caixa = useRef<HTMLElement>(null);
  const router = useRouter();

  const procurado = texto.trim() && simplificar(texto);
  const achados = procurado ? itens.filter((i) => simplificar(i.titulo).includes(procurado)) : [];
  const visiveis = achados.slice(0, MAXIMO);

  function limpar() {
    setTexto("");
    setAberta(false);
  }

  function adicionar() {
    // Ao fechar, a janela devolve o foco a quem o tinha, e o botão já terá sumido.
    caixa.current?.querySelector("input")?.focus();
    limpar();
    pedirAdicionar(texto.trim());
  }

  function aoTeclar(e: React.KeyboardEvent) {
    if (e.key === "Escape") {
      caixa.current?.querySelector("input")?.focus();
      return limpar();
    }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const paradas = [...caixa.current!.querySelectorAll<HTMLElement>("input, a, button")];
    const passo = e.key === "ArrowDown" ? 1 : -1;
    const atual = paradas.indexOf(document.activeElement as HTMLElement);
    paradas[(atual + passo + paradas.length) % paradas.length].focus();
    e.preventDefault();
  }

  return (
    <search
      ref={caixa}
      className="relative block"
      onKeyDown={aoTeclar}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setAberta(false);
      }}
    >
      <CampoDeBusca
        aria-label="Buscar na coleção"
        placeholder="Buscar na sua coleção"
        value={texto}
        onChange={(e) => {
          setTexto(e.target.value);
          setAberta(true);
        }}
        onFocus={() => setAberta(true)}
        onKeyDown={(e) => {
          if (e.key !== "Enter" || !visiveis[0]) return;
          router.push(enderecoDoItem(visiveis[0]));
          limpar();
        }}
      />
      {aberta && procurado && (
        <div className="absolute inset-x-0 top-full z-30 mt-1 max-h-96 overflow-y-auto cartao border border-linha">
          <ul aria-label="Encontrados na coleção">
            {visiveis.map((item) => (
              <li key={item.id}>
                <Link
                  href={enderecoDoItem(item)}
                  onClick={limpar}
                  className="flex items-center gap-3 p-2 transition-colors focus-visible:bg-elevada focus-visible:outline-0 sobre:bg-elevada"
                >
                  <span aria-hidden className="w-8 shrink-0">
                    <Capa item={item} compacta />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold break-words">{item.titulo}</span>
                    <span className="block text-detalhe text-suave">
                      {NOME_TIPO[item.tipo].um}
                      {item.ano && ` de ${item.ano}`},{" "}
                      {item.nota === null ? "sem nota" : `nota ${formatarNota(item.nota)}`}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <p role="status" className="px-3 py-2 text-detalhe text-suave empty:hidden">
            {achados.length === 0
              ? "Ainda não está na sua coleção."
              : achados.length > MAXIMO &&
                `Mais ${achados.length - MAXIMO}. Escreva mais do título.`}
          </p>
          {achados.length === 0 && (
            <div className="px-3 pb-3">
              <Botao onClick={adicionar} className="max-w-full">
                <span className="truncate">Adicionar “{texto.trim()}”</span>
              </Botao>
            </div>
          )}
        </div>
      )}
    </search>
  );
}
