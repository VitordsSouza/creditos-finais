import "server-only";
import { fork } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { arquivoDoCatalogo, FORMATO_DO_CATALOGO } from "@/db/arquivo";
import type { Achado, SituacaoDoCatalogo } from "./busca";
import { comAlgarismos, palavras, semArtigo } from "./titulo";
import { temTmdb } from "./tmdb";

type Linha = {
  id: number;
  titulo: string;
  original: string | null;
  ano: number | null;
  votos: number;
  nomes: string;
};

/**
 * Abre só durante a leitura: no Windows, um catálogo aberto não poderia ser trocado pelo novo.
 * Nulo quando ainda não há catálogo, ou quando ele é de uma versão antiga do app.
 */
function lendo<T>(ler: (db: Database.Database) => T): T | null {
  const arquivo = arquivoDoCatalogo();
  if (!fs.existsSync(arquivo)) return null;
  let db: Database.Database | undefined;
  try {
    db = new Database(arquivo, { readonly: true, fileMustExist: true });
    if (db.pragma("user_version", { simple: true }) !== FORMATO_DO_CATALOGO) return null;
    return ler(db);
  } catch (erro) {
    console.error("Catálogo:", erro);
    return null;
  } finally {
    db?.close();
  }
}

/**
 * Título igual vale por 100 vezes mais votos; começar igual, por 10. Se o igual for o título de origem,
 * vale por mil: é o que põe uma série brasileira na frente de uma estrangeira traduzida do mesmo jeito.
 */
function ordenar(linhas: Linha[], procurado: string) {
  const pontos = ({ nomes, votos, original }: Linha) => {
    const titulos = nomes.split("\n").map((n) => semArtigo(n.split(" ")).join(" "));
    let nivel = titulos.some((t) => t.startsWith(procurado)) ? 1 : 0;
    if (titulos.includes(procurado)) nivel = original === null ? 3 : 2;
    return Math.log10(votos) + nivel;
  };
  return linhas
    .map((linha) => ({ linha, pontos: pontos(linha) }))
    .sort((a, b) => b.pontos - a.pontos)
    .map(({ linha }) => linha);
}

/** Nulo quando não há catálogo. A última palavra pode estar pela metade. */
export function buscarNoCatalogo(tipo: "filme" | "serie", texto: string): Achado[] | null {
  return lendo((db) => {
    const consulta = db.prepare<[string, number, number | null, number | null], Linha>(`
      select o.id, o.titulo, o.original, o.ano, o.votos, o.nomes
      from busca join obras o on o.id = busca.rowid
      where busca match ? and o.serie = ? and (? is null or o.ano = ?)
      order by o.votos desc limit 200
    `);
    const procurar = (termos: string[], ano: number | null) => {
      if (!termos.length) return [];
      // Só letras e números chegam aqui, então as aspas bastam para o texto não virar um comando.
      const frase = termos.map((t) => `"${t}"*`).join(" ");
      const serie = tipo === "serie" ? 1 : 0;
      return ordenar(consulta.all(frase, serie, ano, ano), termos.join(" "));
    };

    const termos = semArtigo(palavras(texto));
    const ultimo = termos.at(-1) ?? "";
    let achados = procurar(termos, null);
    if (!achados.length) achados = procurar(comAlgarismos(termos), null);
    // "duna 1984": o número no fim só é um ano se não fizer parte de nenhum título.
    if (!achados.length && termos.length > 1 && /^(18|19|20)\d\d$/.test(ultimo)) {
      achados = procurar(termos.slice(0, -1), Number(ultimo));
    }
    return achados.slice(0, 8).map((o) => ({
      vinculo: { fonte: "imdb", codigo: `${tipo}/tt${String(o.id).padStart(7, "0")}` },
      titulo: o.titulo,
      original: o.original,
      ano: o.ano,
      capaUrl: null,
      miniatura: null,
    }));
  });
}

type Montagem = { porcento: number | null; erro: string | null };

// No globalThis para o hot reload não esquecer uma montagem em andamento.
const global = globalThis as unknown as { __montagem?: Montagem };
const montagem = () => (global.__montagem ??= { porcento: null, erro: null });

export function situacaoDoCatalogo(): SituacaoDoCatalogo {
  const pronto = lendo(
    (db) =>
      db.prepare("select quando, total from sobre").get() as { quando: number; total: number },
  );
  return {
    pronto,
    ...montagem(),
    semBusca: !pronto && !temTmdb(),
    comTmdb: temTmdb(),
  };
}

/** Em outro processo, para o app continuar respondendo enquanto isso. */
export function montarCatalogo() {
  const atual = montagem();
  if (atual.porcento !== null) return;
  atual.porcento = 0;
  atual.erro = null;

  const terminar = (erro: string | null) => {
    atual.porcento = null;
    atual.erro ??= erro;
  };
  const script = path.join(/* turbopackIgnore: true */ process.cwd(), "scripts", "catalogo.ts");
  const processo = fork(/* turbopackIgnore: true */ script, { execArgv: [] });
  processo.on("message", (recado: { porcento?: number; erro?: string }) => {
    if (recado.porcento !== undefined) atual.porcento = recado.porcento;
    if (recado.erro) atual.erro = recado.erro;
  });
  processo.on("error", (erro) => {
    console.error("Catálogo:", erro);
    terminar("Não foi possível baixar o catálogo.");
  });
  processo.on("exit", (codigo) => terminar(codigo ? "Não foi possível baixar o catálogo." : null));
}

const GENEROS: Record<string, string> = {
  Action: "Ação",
  Adult: "Adulto",
  Adventure: "Aventura",
  Animation: "Animação",
  Biography: "Biografia",
  Comedy: "Comédia",
  Crime: "Crime",
  Documentary: "Documentário",
  Drama: "Drama",
  Family: "Família",
  Fantasy: "Fantasia",
  "Film-Noir": "Noir",
  "Game-Show": "Game show",
  History: "História",
  Horror: "Terror",
  Music: "Música",
  Musical: "Musical",
  Mystery: "Mistério",
  News: "Jornalismo",
  "Reality-TV": "Reality show",
  Romance: "Romance",
  "Sci-Fi": "Ficção científica",
  Short: "Curta",
  Sport: "Esporte",
  "Talk-Show": "Talk show",
  Thriller: "Suspense",
  War: "Guerra",
  Western: "Faroeste",
};

/** O que o catálogo sabe de uma obra, além do que vai para o item. Nulo sem catálogo ou sem a obra. */
export function detalhesNoCatalogo(codigo: string) {
  const id = Number(codigo.match(/^(?:filme|serie)\/tt(\d{7,})$/)?.[1]);
  if (!id) return null;
  return lendo((db) => {
    const obra = db
      .prepare<
        [number],
        {
          original: string | null;
          fim: number | null;
          duracao: number | null;
          generos: string | null;
        }
      >("select original, fim, duracao, generos from obras where id = ?")
      .get(id);
    if (!obra) return null;
    return {
      original: obra.original,
      fim: obra.fim,
      duracao: obra.duracao,
      // Um gênero novo do IMDb aparece como veio até ganhar tradução.
      generos: obra.generos?.split(",").map((g) => GENEROS[g] ?? g) ?? [],
    };
  });
}
