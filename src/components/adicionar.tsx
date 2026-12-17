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
  useEffect(() => aoPedirAdicionar(() => setAberto("novo")), []);

  const secao = SECOES.find((s) => ENDERECO_DA_SECAO[s] === endereco);
  const tipos = secao ? TIPOS_DA_SECAO[secao] : TIPOS;

  return (
    <>
      <Botao variante="principal" onClick={() => setAberto("novo")}>
        Adicionar
      </Botao>
      {aberto && (
        <FormularioItem
          key={aberto === "novo" ? "novo" : aberto.id}
          secao={aberto === "novo" ? secao : secaoDoTipo(aberto.tipo)}
          item={aberto === "novo" ? null : aberto}
          colecao={itens}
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
