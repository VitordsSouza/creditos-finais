"use server";

import { and, eq, inArray, isNull, notInArray } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { lerColecao } from "@/db/consultas";
import { itens, listas, posicoes, vinculos, type Item } from "@/db/schema";
import { montarCatalogo } from "@/lib/catalogo";
import {
  FILTROS,
  MAXIMO_DE_CATEGORIAS,
  MAXIMO_DO_NOME,
  MINIMO_DE_CATEGORIAS,
  TIPOS,
  TIPOS_DA_SECAO,
  notaValida,
  passaNoFiltro,
  vinculoServe,
  type Categoria,
  type Filtro,
  type Posicoes,
  type Secao,
  type Tipo,
  type Vinculo,
} from "@/lib/dominio";
import { EXEMPLOS } from "@/lib/exemplos";
import { destinoNaColecao, type Escolhido } from "@/lib/jogos-da-steam";
import { ERRO_DA_NOTA, lerNota } from "@/lib/nota";
import { detalharNoTmdb, guardarObra } from "@/lib/obra";
import { acharRepetido } from "@/lib/repetidos";

/** "campo" é o nome do campo a corrigir, quando o problema é de um só. "id" é o item salvo. */
export type Resultado = { erro?: string; campo?: string; id?: number };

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
  const nota = lerNota(texto(dados, "nota") ?? "");
  const capaUrl = texto(dados, "capaUrl");
  const concluidoEm = texto(dados, "concluidoEm");
  const origem = { fonte: texto(dados, "fonte") ?? "", codigo: texto(dados, "codigo") ?? "" };

  if (!tipo || !TIPOS.includes(tipo)) return { erro: "Escolha se é filme, série ou jogo." };
  if (!titulo) return { erro: "Escreva o título.", campo: "titulo" };
  if (ano && !/^\d{4}$/.test(ano)) return { erro: "O ano precisa ter 4 dígitos.", campo: "ano" };
  if (nota === undefined) return { erro: ERRO_DA_NOTA, campo: "nota" };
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
    nota,
    capaUrl,
    concluidoEm,
    comentario: texto(dados, "comentario"),
    completou100: tipo === "jogo" && dados.get("completou100") === "on",
    exemplo: false,
  };
  const vinculo = vinculoServe(tipo, origem) ? (origem as Vinculo) : null;

  // O vínculo que o item já tinha continua como está, com os que vieram junto. Um novo do TMDB traz o do IMDb.
  const atuais =
    id === null ? [] : getDb().select().from(vinculos).where(eq(vinculos.itemId, id)).all();
  const mesmo = (v: Vinculo) => (w: Vinculo) => v.fonte === w.fonte && v.codigo === w.codigo;
  const mantido = vinculo !== null && atuais.some(mesmo(vinculo));
  const doTmdb =
    !mantido && vinculo?.fonte === "tmdb" ? await detalharNoTmdb(vinculo.codigo) : null;
  const ligados: Vinculo[] = mantido
    ? atuais.filter((v) => vinculoServe(tipo, v))
    : [vinculo, doTmdb?.imdb].filter((v): v is Vinculo => !!v);

  const resultado = getDb().transaction((tx): Resultado => {
    const colecao = lerColecao(tx);
    // Mesmo código em qualquer fonte é certeza. Só o título é aviso quando todas as fontes concordam.
    const achados = (ligados.length ? ligados : [null]).map((v) =>
      acharRepetido({ id, ...valores, vinculo: v }, colecao),
    );
    const repetido =
      achados.find((r) => r?.certeza) ?? (achados.every(Boolean) ? achados[0] : null);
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
      tipo === "jogo" ? ["imdb", "tmdb", "igdb"] : ["imdb", "tmdb", "igdb", "steam"];
    tx.delete(vinculos)
      .where(and(eq(vinculos.itemId, id), inArray(vinculos.fonte, trocaveis)))
      .run();
    if (ligados.length)
      tx.insert(vinculos)
        .values(ligados.map((v) => ({ itemId: id!, fonte: v.fonte, codigo: v.codigo })))
        .run();
    return { id };
  });

  if (resultado.id && !mantido) guardarObra(ligados, doTmdb?.obra);

  // Também na recusa: se o item entrou por outra aba, a tela passa a conhecê-lo e mostra o aviso.
  refresh();
  return resultado;
}

const escolhidoValido = (j: Escolhido) =>
  /^\d+$/.test(j.codigo) &&
  typeof j.titulo === "string" &&
  j.titulo.trim() !== "" &&
  (j.ano === null || Number.isInteger(j.ano)) &&
  /^https:\/\//.test(j.capaUrl) &&
  typeof j.platinado === "boolean";

/** Guarda os jogos escolhidos. No que já está na coleção, só a platina pode mudar, e só para mais. */
export async function trazerDaSteam(
  escolhidos: Escolhido[],
): Promise<{ erro: string } | { novos: number; platinas: number }> {
  if (!Array.isArray(escolhidos) || !escolhidos.every(escolhidoValido)) {
    return { erro: "Os jogos escolhidos vieram com problema. Leia a Steam de novo." };
  }
  const feito = getDb().transaction((tx) => {
    // Lida de novo: a coleção pode ter mudado desde que a página mostrou os jogos.
    const colecao = lerColecao(tx);
    let novos = 0;
    let platinas = 0;
    // De trás para a frente, para o primeiro da página ser o último a entrar e aparecer no alto.
    for (const { codigo, titulo, ano, capaUrl, platinado } of escolhidos.toReversed()) {
      const destino = destinoNaColecao({ codigo, titulo, ano, platinado }, colecao);
      if (destino.acao === "nada") continue;
      const vinculo = { fonte: "steam" as const, codigo };
      if (destino.acao === "novo") {
        const item = tx
          .insert(itens)
          .values({ tipo: "jogo", titulo, ano, capaUrl, completou100: platinado })
          .returning()
          .get();
        tx.insert(vinculos)
          .values({ itemId: item.id, ...vinculo })
          .run();
        colecao.push({ ...item, vinculos: [vinculo] });
        novos++;
        continue;
      }
      const { item } = destino;
      tx.update(itens)
        .set({ completou100: true, alteradoEm: new Date() })
        .where(eq(itens.id, item.id))
        .run();
      if (!item.vinculos.some((v) => v.fonte === "steam")) {
        tx.insert(vinculos)
          .values({ itemId: item.id, ...vinculo })
          .run();
        item.vinculos.push(vinculo);
      }
      item.completou100 = true;
      platinas++;
    }
    return { novos, platinas };
  });
  refresh();
  return feito;
}

/** A capa que chegou depois de o item ser salvo. Não troca uma que a pessoa tenha posto. */
export async function guardarCapa(id: number, capaUrl: string) {
  if (!/^https?:\/\//i.test(capaUrl)) return;
  getDb()
    .update(itens)
    .set({ capaUrl })
    .where(and(eq(itens.id, id), isNull(itens.capaUrl)))
    .run();
  refresh();
}

/** Começa e volta logo. O andamento vem de /api/catalogo. */
export async function baixarCatalogo() {
  montarCatalogo();
}

/** Só a nota, sem abrir o formulário. Como em qualquer edição, o item deixa de ser um exemplo. */
export async function darNota(id: number, nota: number): Promise<Resultado> {
  if (!notaValida(nota)) return { erro: ERRO_DA_NOTA };
  const mudou = getDb()
    .update(itens)
    .set({ nota, exemplo: false, alteradoEm: new Date() })
    .where(eq(itens.id, id))
    .run();
  refresh();
  return mudou.changes ? {} : { erro: "Este item não existe mais. Ele pode ter sido excluído." };
}

/** Tudo o que sai do banco junto com um item. */
export type Excluido = {
  item: Item;
  vinculos: (typeof vinculos.$inferSelect)[];
  posicoes: (typeof posicoes.$inferSelect)[];
};

/** Devolve o que foi apagado, para a tela poder desfazer. Nulo se o item já não existia. */
export async function excluirItem(id: number): Promise<Excluido | null> {
  const excluido = getDb().transaction((tx) => {
    const ligados = tx.select().from(vinculos).where(eq(vinculos.itemId, id)).all();
    const lugares = tx.select().from(posicoes).where(eq(posicoes.itemId, id)).all();
    const item = tx.delete(itens).where(eq(itens.id, id)).returning().get();
    return item ? { item, vinculos: ligados, posicoes: lugares } : null;
  });
  refresh();
  return excluido;
}

/** Põe o item de volta com tudo o que tinha, menos o lugar em listas que não existem mais. */
export async function desfazerExclusao(excluido: Excluido): Promise<Resultado> {
  const { item } = excluido;
  const resultado = getDb().transaction((tx): Resultado => {
    const colecao = lerColecao(tx);
    // Um segundo clique, ou outra aba, já trouxe de volta.
    if (colecao.some((i) => i.id === item.id)) return {};
    for (const vinculo of excluido.vinculos) {
      const repetido = acharRepetido({ ...item, vinculo }, colecao);
      if (repetido) return { erro: `${repetido.item.titulo} já está na sua coleção de novo.` };
    }

    const existentes = new Set(
      tx
        .select()
        .from(listas)
        .all()
        .map((l) => l.id),
    );
    const lugares = excluido.posicoes.filter((l) => existentes.has(l.listaId));
    tx.insert(itens).values(item).run();
    if (excluido.vinculos.length) tx.insert(vinculos).values(excluido.vinculos).run();
    if (lugares.length) tx.insert(posicoes).values(lugares).run();
    return {};
  });
  refresh();
  return resultado;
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

function lerLista(dados: FormData) {
  const nome = texto(dados, "nome");
  const filtro = texto(dados, "filtro") as Filtro | null;
  if (!nome) return { erro: "Dê um nome para a lista.", campo: "nome" } as const;
  if (!filtro || !FILTROS.includes(filtro))
    return { erro: "Escolha o que entra na lista." } as const;
  return { nome, filtro };
}

export async function criarLista(dados: FormData): Promise<Resultado> {
  const lida = lerLista(dados);
  if ("erro" in lida) return lida;
  const { id } = getDb().insert(listas).values(lida).returning().get();
  redirect(`/tier-lists/${id}`);
}

/**
 * Muda nome, o que entra e as categorias. Quem sai pelo filtro guarda o lugar, para quando voltar.
 * Quem estava em uma categoria removida volta a não ter lugar. Categoria nova chega sem código.
 */
export async function editarLista(
  id: number,
  dados: FormData,
  novas: (Pick<Categoria, "nome"> & Partial<Categoria>)[],
): Promise<Resultado> {
  const lida = lerLista(dados);
  if ("erro" in lida) return lida;
  if (novas.length < MINIMO_DE_CATEGORIAS || novas.length > MAXIMO_DE_CATEGORIAS) {
    return { erro: `Use de ${MINIMO_DE_CATEGORIAS} a ${MAXIMO_DE_CATEGORIAS} categorias.` };
  }
  if (novas.some(({ nome }) => !nome.trim() || nome.trim().length > MAXIMO_DO_NOME)) {
    return { erro: `Cada categoria precisa de um nome, com até ${MAXIMO_DO_NOME} letras.` };
  }

  const existe = getDb().transaction((tx) => {
    const atual = tx.select().from(listas).where(eq(listas.id, id)).get();
    if (!atual) return false;
    const codigos = new Set(atual.categorias.map((c) => c.codigo));
    const categorias = novas.map(({ codigo, nome }) => ({
      // Sair do conjunto impede que duas categorias fiquem com o mesmo código.
      codigo: codigo && codigos.delete(codigo) ? codigo : crypto.randomUUID(),
      nome: nome.trim(),
    }));
    tx.update(listas)
      .set({ ...lida, categorias })
      .where(eq(listas.id, id))
      .run();
    const ficam = categorias.map((c) => c.codigo);
    tx.delete(posicoes)
      .where(and(eq(posicoes.listaId, id), notInArray(posicoes.tier, ficam)))
      .run();
    return true;
  });
  refresh();
  return existe ? {} : { erro: "Esta lista não existe mais. Ela pode ter sido excluída." };
}

export async function excluirLista(id: number) {
  getDb().delete(listas).where(eq(listas.id, id)).run();
  redirect("/tier-lists");
}

/**
 * Substitui a classificação da lista pela que está na tela. Quem está fora do filtro não aparece na tela,
 * então guarda o lugar que tinha.
 */
export async function salvarPosicoes(listaId: number, novas: Posicoes) {
  const linhas = Object.entries(novas).flatMap(([tier, ids]) =>
    ids.map((itemId, ordem) => ({ listaId, itemId, tier, ordem })),
  );
  getDb().transaction((tx) => {
    const lista = tx.select().from(listas).where(eq(listas.id, listaId)).get();
    if (!lista) return;
    // Uma tela aberta antes de as categorias mudarem apagaria lugares sem querer.
    if (
      lista.categorias
        .map((c) => c.codigo)
        .sort()
        .join() !== Object.keys(novas).sort().join()
    ) {
      throw new Error("As categorias desta lista mudaram.");
    }
    const dentro = tx
      .select()
      .from(itens)
      .all()
      .filter((i) => passaNoFiltro(i, lista.filtro) || linhas.some((l) => l.itemId === i.id))
      .map((i) => i.id);
    tx.delete(posicoes)
      .where(and(eq(posicoes.listaId, listaId), inArray(posicoes.itemId, dentro)))
      .run();
    if (linhas.length) tx.insert(posicoes).values(linhas).run();
  });
}
