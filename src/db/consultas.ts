import "server-only";
import { and, asc, desc, eq, isNull } from "drizzle-orm";
import { connection } from "next/server";
import { cache } from "react";
import {
  CATEGORIAS_INICIAIS,
  passaNoFiltro,
  type Categoria,
  type Posicoes,
  type Tipo,
  type Vinculo,
} from "@/lib/dominio";
import { acharCapa } from "@/lib/capa-da-obra";
import { limparCapasDoDia } from "@/lib/capas";
import { chaveDosDetalhes } from "@/lib/obra";
import { pastaDeCapas, pastaDeDetalhes } from "./arquivo";
import { getDb } from "./index";
import { itens, listas, posicoes, vinculos, type Item } from "./schema";

export function posicoesVazias(categorias = CATEGORIAS_INICIAIS): Posicoes {
  return Object.fromEntries(categorias.map((c) => [c.codigo, []]));
}

export type ItemDaColecao = Item & { vinculos: Vinculo[] };

export function lerColecao(db: Pick<ReturnType<typeof getDb>, "select">): ItemDaColecao[] {
  const porItem = new Map<number, Vinculo[]>();
  for (const { itemId, fonte, codigo } of db.select().from(vinculos).all()) {
    porItem.set(itemId, [...(porItem.get(itemId) ?? []), { fonte, codigo }]);
  }
  const todos = db.select().from(itens).orderBy(desc(itens.id)).all();
  return todos.map((i) => ({ ...i, vinculos: porItem.get(i.id) ?? [] }));
}

const DIA = 24 * 60 * 60 * 1000;
const global = globalThis as unknown as { __capasProcuradasEm?: number };

/**
 * Uma vez por dia, sem ninguém esperar, procura as capas que faltam nos itens vindos do catálogo. É o
 * que preenche as antigas quando a pessoa põe uma chave depois.
 */
async function completarCapasDoDia(colecao: ItemDaColecao[]) {
  if (Date.now() - (global.__capasProcuradasEm ?? 0) < DIA) return;
  global.__capasProcuradasEm = Date.now();
  for (const item of colecao) {
    const vinculo = !item.capaUrl && item.vinculos.find((v) => v.fonte === "imdb");
    const capaUrl = vinculo && (await acharCapa(vinculo.codigo));
    if (!capaUrl) continue;
    getDb()
      .update(itens)
      .set({ capaUrl })
      .where(and(eq(itens.id, item.id), isNull(itens.capaUrl)))
      .run();
  }
}

/** O topo e a página pedem os mesmos itens: a leitura acontece uma vez só por visita. */
export const buscarItens = cache(async () => {
  await connection();
  const colecao = lerColecao(getDb());
  const detalhes = pastaDeDetalhes();
  limparCapasDoDia(
    pastaDeCapas(),
    colecao.flatMap((i) => i.capaUrl ?? []),
    detalhes
      ? { pasta: detalhes, emUso: colecao.flatMap((i) => chaveDosDetalhes(i.vinculos) ?? []) }
      : undefined,
  );
  void completarCapasDoDia(colecao).catch((erro) => console.error("Capas que faltam:", erro));
  return colecao;
});

export type ResumoLista = {
  id: number;
  nome: string;
  filtro: (typeof listas.$inferSelect)["filtro"];
  categorias: Categoria[];
  total: number;
  /** Pelo código da categoria. */
  porTier: Record<string, { id: number; tipo: Tipo }[]>;
};

export async function buscarListas(): Promise<ResumoLista[]> {
  await connection();
  const db = getDb();
  const todosItens = db.select().from(itens).all();
  const todasPosicoes = db.select().from(posicoes).orderBy(asc(posicoes.ordem)).all();

  return db
    .select()
    .from(listas)
    .orderBy(desc(listas.id))
    .all()
    .map((lista) => {
      const dentro = new Map(
        todosItens.filter((i) => passaNoFiltro(i, lista.filtro)).map((i) => [i.id, i.tipo]),
      );
      const porTier: ResumoLista["porTier"] = Object.fromEntries(
        lista.categorias.map((c) => [c.codigo, []]),
      );
      for (const p of todasPosicoes) {
        const tipo = p.listaId === lista.id && dentro.get(p.itemId);
        if (tipo) porTier[p.tier]?.push({ id: p.itemId, tipo });
      }
      return { ...lista, total: dentro.size, porTier };
    });
}

export async function buscarLista(id: number) {
  await connection();
  const db = getDb();
  const lista = db.select().from(listas).where(eq(listas.id, id)).get();
  if (!lista) return null;

  const candidatos = db
    .select()
    .from(itens)
    .orderBy(desc(itens.id))
    .all()
    .filter((i) => passaNoFiltro(i, lista.filtro));
  const ids = new Set(candidatos.map((i) => i.id));

  const iniciais = posicoesVazias(lista.categorias);
  const salvas = db
    .select()
    .from(posicoes)
    .where(eq(posicoes.listaId, id))
    .orderBy(asc(posicoes.ordem))
    .all();
  for (const p of salvas) if (ids.has(p.itemId)) iniciais[p.tier]?.push(p.itemId);

  return { lista, itens: candidatos, posicoes: iniciais };
}
