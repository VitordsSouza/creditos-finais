import { integer, primaryKey, real, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { FILTROS, TIERS, TIPOS } from "../lib/dominio";

export const itens = sqliteTable("itens", {
  id: integer().primaryKey({ autoIncrement: true }),
  tipo: text({ enum: TIPOS }).notNull(),
  titulo: text().notNull(),
  ano: integer(),
  capaUrl: text("capa_url"),
  /** De 0 a 10. Nulo quando ainda não tem nota. Não interfere nas tier lists. */
  nota: real(),
  comentario: text(),
  concluidoEm: text("concluido_em"),
  completou100: integer("completou_100", { mode: "boolean" }).notNull().default(false),
  exemplo: integer({ mode: "boolean" }).notNull().default(false),
});

export const listas = sqliteTable("listas", {
  id: integer().primaryKey({ autoIncrement: true }),
  nome: text().notNull(),
  /** Define quais itens da coleção aparecem na lista. */
  filtro: text({ enum: FILTROS }).notNull().default("tudo"),
});

/** Onde cada item está em cada lista. Sem registro = "não classificado". */
export const posicoes = sqliteTable(
  "posicoes",
  {
    listaId: integer("lista_id")
      .notNull()
      .references(() => listas.id, { onDelete: "cascade" }),
    itemId: integer("item_id")
      .notNull()
      .references(() => itens.id, { onDelete: "cascade" }),
    tier: text({ enum: TIERS }).notNull(),
    ordem: integer().notNull(),
  },
  (t) => [primaryKey({ columns: [t.listaId, t.itemId] })],
);

export type Item = typeof itens.$inferSelect;
export type Lista = typeof listas.$inferSelect;
