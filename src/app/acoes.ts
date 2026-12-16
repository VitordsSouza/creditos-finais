"use server";

import { eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { itens, listas, posicoes } from "@/db/schema";
import { FILTROS, TIERS, TIPOS, type Filtro, type Posicoes, type Tipo } from "@/lib/dominio";
import { EXEMPLOS } from "@/lib/exemplos";

export type Resultado = { erro?: string };

function texto(dados: FormData, campo: string) {
  const valor = dados.get(campo);
  return typeof valor === "string" && valor.trim() ? valor.trim() : null;
}

export async function salvarItem(id: number | null, dados: FormData): Promise<Resultado> {
  const tipo = texto(dados, "tipo") as Tipo | null;
  const titulo = texto(dados, "titulo");
  const ano = texto(dados, "ano");
  const nota = texto(dados, "nota")?.replace(",", ".");
  const capaUrl = texto(dados, "capaUrl");
  const concluidoEm = texto(dados, "concluidoEm");

  if (!tipo || !TIPOS.includes(tipo)) return { erro: "Escolha se é filme, série ou jogo." };
  if (!titulo) return { erro: "Escreva o título." };
  if (ano && !/^\d{4}$/.test(ano)) return { erro: "O ano precisa ter 4 dígitos." };
  if (nota && !(Number(nota) >= 0 && Number(nota) <= 10)) {
    return { erro: "A nota precisa ficar entre 0 e 10." };
  }
  if (capaUrl && !/^https?:\/\//i.test(capaUrl)) {
    return { erro: "O link da capa precisa começar com http:// ou https://." };
  }
  if (concluidoEm && !/^\d{4}-\d{2}-\d{2}$/.test(concluidoEm)) return { erro: "Data inválida." };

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

  const db = getDb();
  if (id === null) db.insert(itens).values(valores).run();
  else db.update(itens).set(valores).where(eq(itens.id, id)).run();

  refresh();
  return {};
}

export async function excluirItem(id: number) {
  getDb().delete(itens).where(eq(itens.id, id)).run();
  refresh();
}

export async function adicionarExemplos() {
  getDb()
    .insert(itens)
    .values(EXEMPLOS.map((e) => ({ ...e, exemplo: true })))
    .run();
  refresh();
}

export async function removerExemplos() {
  getDb().delete(itens).where(eq(itens.exemplo, true)).run();
  refresh();
}

export async function criarLista(dados: FormData): Promise<Resultado> {
  const nome = texto(dados, "nome");
  const filtro = texto(dados, "filtro") as Filtro | null;
  if (!nome) return { erro: "Dê um nome para a lista." };
  if (!filtro || !FILTROS.includes(filtro)) return { erro: "Escolha o que entra na lista." };

  const { id } = getDb().insert(listas).values({ nome, filtro }).returning().get();
  redirect(`/tier-lists/${id}`);
}

export async function excluirLista(id: number) {
  getDb().delete(listas).where(eq(listas.id, id)).run();
  redirect("/");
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
