"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { desfazerExclusao, type Excluido } from "@/app/acoes";
import { ENDERECO_DA_SECAO, secaoDoTipo } from "@/lib/dominio";
import { mudarEndereco } from "@/lib/endereco";
import { guardarExclusao, useExclusao } from "@/lib/exclusao";
import { Botao } from "./botao";

/**
 * Oferece "Desfazer" depois de excluir um item, até ser fechado, outra exclusão ou outra página. Sair da
 * ficha não conta: excluir lá leva para a coleção.
 */
export function AvisoDeExclusao() {
  const pagina = usePathname();
  const excluido = useExclusao();
  useEffect(
    () => () => {
      if (!pagina.startsWith("/item/")) guardarExclusao(null);
    },
    [pagina],
  );
  return excluido && <Desfazer key={excluido.item.id} excluido={excluido} />;
}

function Desfazer({ excluido }: { excluido: Excluido }) {
  const { item } = excluido;
  const [erro, setErro] = useState<string>();
  const [ocupado, iniciar] = useTransition();
  const botao = useRef<HTMLButtonElement>(null);

  // O botão que tinha o foco saiu da tela junto com o item.
  useEffect(() => botao.current?.focus(), []);

  function desfazer() {
    iniciar(async () => {
      try {
        const resultado = await desfazerExclusao(excluido);
        if (resultado.erro) return setErro(resultado.erro);
        guardarExclusao(null);
        if (window.location.pathname === ENDERECO_DA_SECAO[secaoDoTipo(item.tipo)]) {
          mudarEndereco({ item: item.id });
        }
      } catch {
        setErro("Não foi possível desfazer. Confira se o servidor do app está rodando.");
      }
    });
  }

  return (
    <div
      role="status"
      className="fixed inset-x-4 bottom-4 z-30 mx-auto flex w-fit flex-wrap items-center gap-x-4 gap-y-2 cartao border border-suave py-2 pr-2 pl-4"
    >
      <p className="max-w-prose min-w-0 break-words">
        {erro ?? (
          <>
            Você excluiu <span className="font-semibold">{item.titulo}</span>.
          </>
        )}
      </p>
      <div className="ml-auto flex gap-2">
        <Botao ref={botao} disabled={ocupado} onClick={desfazer}>
          Desfazer
        </Botao>
        <Botao variante="texto" onClick={() => guardarExclusao(null)}>
          Fechar
        </Botao>
      </div>
    </div>
  );
}
