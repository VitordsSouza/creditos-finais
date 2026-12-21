import { integer, primaryKey, real, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import { CATEGORIAS_INICIAIS, FILTROS, FONTES, TIPOS, type Categoria } from "../lib/dominio";

const momento = (nome: string) =>
  integer(nome, { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date());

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
  criadoEm: momento("criado_em"),
  /** Muda ao salvar o formulário. Classificar em uma tier list não conta. */
  alteradoEm: momento("alterado_em"),
});

/** De onde o item veio. Sem registro = preenchido à mão. */
export const vinculos = sqliteTable(
  "vinculos",
  {
    itemId: integer("item_id")
      .notNull()
      .references(() => itens.id, { onDelete: "cascade" }),
    fonte: text({ enum: FONTES }).notNull(),
    /** O código na fonte. No TMDB e no IMDb leva o tipo: "movie/550", "filme/tt0137523". */
    codigo: text().notNull(),
  },
  (t) => [
    // O mesmo filme não entra duas vezes, e um item não aponta para dois filmes.
    primaryKey({ columns: [t.fonte, t.codigo] }),
    uniqueIndex("vinculos_item_fonte").on(t.itemId, t.fonte),
  ],
);

export const listas = sqliteTable("listas", {
  id: integer().primaryKey({ autoIncrement: true }),
  nome: text().notNull(),
  /** Define quais itens da coleção aparecem na lista. */
  filtro: text({ enum: FILTROS }).notNull().default("tudo"),
  /** Da melhor para a pior. */
  categorias: text({ mode: "json" }).$type<Categoria[]>().notNull().default(CATEGORIAS_INICIAIS),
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
    /** O código da categoria, dentro da lista. */
    tier: text().notNull(),
    ordem: integer().notNull(),
  },
  (t) => [primaryKey({ columns: [t.listaId, t.itemId] })],
);

export type Item = typeof itens.$inferSelect;
export type Lista = typeof listas.$inferSelect;
