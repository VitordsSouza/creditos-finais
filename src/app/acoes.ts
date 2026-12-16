"use server";

import { and, eq, inArray } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { lerColecao } from "@/db/consultas";
import { itens, listas, posicoes, vinculos } from "@/db/schema";
import {
  FILTROS,
  TIERS,
  TIPOS,
  TIPOS_DA_SECAO,
  notaValida,
  vinculoServe,
  type Filtro,
  type Posicoes,
  type Secao,
  type Tipo,
  type Vinculo,
} from "@/lib/dominio";
import { EXEMPLOS } from "@/lib/exemplos";
import { acharRepetido } from "@/lib/repetidos";

/** "campo" é o nome do campo a corrigir, quando o problema é de um só. */
export type Resultado = { erro?: string; campo?: string };

function texto(dados: FormData, campo: string) {
  const valor = dados.get(campo);
  return typeof valor === "string" && valor.trim() ? valor.trim() : null;
}

/** "mesmoAssim" aceita um título que já existe. Nunca aceita o mesmo código na mesma fonte. */
export async function salvarItem(
  id: number | null,
  dados: FormData,
  { mesmoAssim = false } = {},
): Promise<Resultado> {
  const tipo = texto(dados, "tipo") as Tipo | null;
  const titulo = texto(dados, "titulo");
  const ano = texto(dados, "ano");
  const nota = texto(dados, "nota")?.replace(",", ".");
  const capaUrl = texto(dados, "capaUrl");
  const concluidoEm = texto(dados, "concluidoEm");
  const origem = { fonte: texto(dados, "fonte") ?? "", codigo: texto(dados, "codigo") ?? "" };

  if (!tipo || !TIPOS.includes(tipo)) return { erro: "Escolha se é filme, série ou jogo." };
  if (!titulo) return { erro: "Escreva o título.", campo: "titulo" };
  if (ano && !/^\d{4}$/.test(ano)) return { erro: "O ano precisa ter 4 dígitos.", campo: "ano" };
  if (nota && !(Number(nota) >= 0 && Number(nota) <= 10)) {
    return { erro: "A nota precisa ficar entre 0 e 10.", campo: "nota" };
  }
  if (capaUrl && !/^https?:\/\//i.test(capaUrl)) {
    return {
      erro: "O link da capa precisa começar com http:// ou https://.",
      campo: "capaUrl",
    };
  }
  if (concluidoEm && !/^\d{4}-\d{2}-\d{2}$/.test(concluidoEm)) {
    return { erro: "Data inválida.", campo: "concluidoEm" };
  }

  const valores = {
    tipo,
    titulo,
    ano: ano ? Number(ano) : null,
    nota: nota ? Math.round(Number(nota) * 10) / 10 : null,
    capaUrl,
    concluidoEm,
    comentario: texto(dados, "comentario"),
    completou100: tipo === "jogo" && dados.get("completou100") === "on",
    exemplo: false,
  };
  const vinculo = vinculoServe(tipo, origem) ? (origem as Vinculo) : null;

  const resultado = getDb().transaction((tx): Resultado => {
    const repetido = acharRepetido({ id, ...valores, vinculo }, lerColecao(tx));
    if (repetido && (repetido.certeza || !mesmoAssim)) {
      return { erro: `${repetido.item.titulo} já está na sua coleção.` };
    }

    if (id === null) {
      id = tx.insert(itens).values(valores).returning().get().id;
    } else {
      const alteradoEm = new Date();
      const mudou = tx
        .update(itens)
        .set({ ...valores, alteradoEm })
        .where(eq(itens.id, id))
        .run();
      if (!mudou.changes) return { erro: "Este item não existe mais. Ele pode ter sido excluído." };
    }

    // O formulário manda no vínculo da busca. O da Steam só sai se deixar de ser um jogo.
    const trocaveis: Vinculo["fonte"][] =
      tipo === "jogo" ? ["tmdb", "igdb"] : ["tmdb", "igdb", "steam"];
    tx.delete(vinculos)
      .where(and(eq(vinculos.itemId, id), inArray(vinculos.fonte, trocaveis)))
      .run();
    if (vinculo)
      tx.insert(vinculos)
        .values({ itemId: id, ...vinculo })
        .run();
    return {};
  });

  // Também na recusa: se o item entrou por outra aba, a tela passa a conhecê-lo e mostra o aviso.
  refresh();
  return resultado;
}

/** Só a nota, sem abrir o formulário. Como em qualquer edição, o item deixa de ser um exemplo. */
export async function darNota(id: number, nota: number): Promise<Resultado> {
  if (!notaValida(nota)) return { erro: "A nota precisa ficar entre 0 e 10." };
  const mudou = getDb()
    .update(itens)
    .set({ nota, exemplo: false, alteradoEm: new Date() })
    .where(eq(itens.id, id))
    .run();
  refresh();
  return mudou.changes ? {} : { erro: "Este item não existe mais. Ele pode ter sido excluído." };
}

export async function excluirItem(id: number) {
  getDb().delete(itens).where(eq(itens.id, id)).run();
  refresh();
}

/** Os exemplos entram e saem por página: mexer nos de jogos não toca nos filmes. Sem página, entram todos. */
export async function adicionarExemplos(secao?: Secao) {
  const daqui = EXEMPLOS.filter((e) => !secao || TIPOS_DA_SECAO[secao].includes(e.tipo));
  getDb()
    .insert(itens)
    .values(daqui.map((e) => ({ ...e, exemplo: true })))
    .run();
  refresh();
}

export async function removerExemplos(secao: Secao) {
  getDb()
    .delete(itens)
    .where(and(eq(itens.exemplo, true), inArray(itens.tipo, [...TIPOS_DA_SECAO[secao]])))
    .run();
  refresh();
}

export async function criarLista(dados: FormData): Promise<Resultado> {
  const nome = texto(dados, "nome");
  const filtro = texto(dados, "filtro") as Filtro | null;
  if (!nome) return { erro: "Dê um nome para a lista.", campo: "nome" };
  if (!filtro || !FILTROS.includes(filtro)) return { erro: "Escolha o que entra na lista." };

  const { id } = getDb().insert(listas).values({ nome, filtro }).returning().get();
  redirect(`/tier-lists/${id}`);
}

export async function excluirLista(id: number) {
  getDb().delete(listas).where(eq(listas.id, id)).run();
  redirect("/tier-lists");
}

/** Substitui a classificação inteira da lista pela que está na tela. */
export async function salvarPosicoes(listaId: number, novas: Posicoes) {
  const linhas = TIERS.flatMap((tier) =>
    novas[tier].map((itemId, ordem) => ({ listaId, itemId, tier, ordem })),
  );
  getDb().transaction((tx) => {
    tx.delete(posicoes).where(eq(posicoes.listaId, listaId)).run();
    if (linhas.length) tx.insert(posicoes).values(linhas).run();
  });
}
