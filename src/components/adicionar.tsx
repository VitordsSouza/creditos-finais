"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { ItemDaColecao } from "@/db/consultas";
import { ENDERECO_DA_SECAO, SECOES, secaoDoTipo, TIPOS, TIPOS_DA_SECAO } from "@/lib/dominio";
import { mudarEndereco, SEM_FILTROS } from "@/lib/endereco";
import { aoPedirAdicionar } from "@/lib/pedido-de-adicionar";
import { Botao } from "./botao";
import { FormularioItem } from "./formulario-item";

/** O botão do topo. Em uma página da coleção, oferece só os tipos dela e começa pelo do filtro. */
export function Adicionar({ itens }: { itens: ItemDaColecao[] }) {
  const endereco = usePathname();
  const filtro = useSearchParams().get("tipo");
  const [aberto, setAberto] = useState<ItemDaColecao | "novo" | null>(null);
  const [titulo, setTitulo] = useState("");

  function abrirNovo(titulo: string) {
    setTitulo(titulo);
    setAberto("novo");
  }
  useEffect(() => aoPedirAdicionar(abrirNovo), []);

  const secao = SECOES.find((s) => ENDERECO_DA_SECAO[s] === endereco);
  const tipos = secao ? TIPOS_DA_SECAO[secao] : TIPOS;

  return (
    <>
      <Botao variante="principal" onClick={() => abrirNovo("")}>
        Adicionar
      </Botao>
      {aberto && (
        <FormularioItem
          key={aberto === "novo" ? "novo" : aberto.id}
          // A busca do topo vale para a coleção inteira, então o título dela pode ser de qualquer tipo.
          secao={aberto !== "novo" ? secaoDoTipo(aberto.tipo) : titulo ? undefined : secao}
          item={aberto === "novo" ? null : aberto}
          colecao={itens}
          tituloInicial={titulo}
          tipoInicial={tipos.find((t) => t === filtro) ?? tipos[0]}
          aoAbrir={setAberto}
          aoFechar={(guardado) => {
            setAberto(null);
            // O item novo fica escolhido. Os filtros que podem escondê-lo saem.
            if (!guardado || secao !== secaoDoTipo(guardado.tipo)) return;
            mudarEndereco({
              ...SEM_FILTROS,
              ...(filtro === guardado.tipo && { tipo: filtro }),
              item: guardado.id,
            });
          }}
        />
      )}
    </>
  );
}
