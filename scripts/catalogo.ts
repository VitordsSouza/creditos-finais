// Monta o catálogo de filmes e séries com os arquivos abertos do IMDb. Uso: npm run catalogo.
// O app roda este mesmo arquivo quando a pessoa clica em "Baixar catálogo".
// Roda direto no Node, sem compilar, então os imports daqui precisam da extensão .ts.
import fs from "node:fs";
import path from "node:path";
import { Writable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { StringDecoder } from "node:string_decoder";
import { setTimeout as esperar } from "node:timers/promises";
import { createGunzip } from "node:zlib";
import Database from "better-sqlite3";
import { arquivoDoCatalogo, FORMATO_DO_CATALOGO } from "../src/db/arquivo.ts";
import { comAlgarismos, palavras } from "../src/lib/titulo.ts";

/** Erro esperado: a mensagem basta, sem o rastro técnico. */
export class ErroDeCatalogo extends Error {}

const ORIGEM = "https://datasets.imdbws.com";
const ARQUIVOS = ["title.ratings", "title.basics", "title.akas"] as const;
/** Sem nenhum dado por este tempo, a conexão caiu. */
const ESPERA = 30_000;
const TENTATIVAS = 5;
const MINIMO_DE_VOTOS = 25;

const SERIE: Record<string, 0 | 1> = {
  movie: 0,
  tvMovie: 0,
  tvSpecial: 0,
  video: 0,
  tvSeries: 1,
  tvMiniSeries: 1,
};

type Obra = {
  serie: 0 | 1;
  internacional: string;
  original: string;
  ano: number | null;
  /** Ano em que a série terminou. */
  fim: number | null;
  /** Em minutos. Nas séries, a de um episódio. */
  duracao: number | null;
  /** Em inglês, separados por vírgula, como o IMDb escreve. */
  generos: string | null;
  votos: number;
  brasileiro?: string;
  /** O título que o próprio site do IMDb mostra no Brasil, quando há mais de um. */
  oficial?: boolean;
  outros: string[];
};

const endereco = (origem: string, nome: string) => `${origem}/${nome}.tsv.gz`;

async function pedir(url: string, opcoes?: RequestInit) {
  const resposta = await fetch(url, opcoes);
  if (!resposta.ok) throw new ErroDeCatalogo("O IMDb não entregou os arquivos. Tente mais tarde.");
  return resposta;
}

/** Se a conexão cair, continua do ponto em que parou. */
async function* receber(url: string, aoReceber: (bytes: number) => void) {
  let recebido = 0;
  let versao: string | null = null;
  let falhas = 0;
  for (;;) {
    const controle = new AbortController();
    let relogio = setTimeout(() => controle.abort(), ESPERA);
    try {
      const headers = new Headers();
      if (recebido) headers.set("Range", `bytes=${recebido}-`);
      if (recebido && versao) headers.set("If-Range", versao);
      const resposta = await pedir(url, { signal: controle.signal, headers });
      if (recebido && resposta.status !== 206) {
        throw new ErroDeCatalogo("O IMDb trocou os arquivos durante o download. Tente de novo.");
      }
      versao ??= resposta.headers.get("etag");
      const leitor = resposta.body!.getReader();
      for (;;) {
        clearTimeout(relogio);
        relogio = setTimeout(() => controle.abort(), ESPERA);
        const { done, value } = await leitor.read();
        // O tempo em que o app processa esta parte não conta como espera da rede.
        clearTimeout(relogio);
        if (done) return;
        recebido += value.length;
        falhas = 0;
        aoReceber(value.length);
        yield value;
      }
    } catch (erro) {
      if (erro instanceof ErroDeCatalogo || ++falhas >= TENTATIVAS) throw erro;
      await esperar(falhas * 1000);
    } finally {
      clearTimeout(relogio);
      controle.abort();
    }
  }
}

/** Lê um arquivo linha a linha enquanto ele chega, sem guardar no disco. */
async function ler(
  url: string,
  colunas: string[],
  cada: (linha: string, ...valores: string[]) => void,
  aoReceber: (bytes: number) => void,
) {
  const texto = new StringDecoder("utf8");
  let resto = "";
  let posicoes: number[] | undefined;
  const separar = new Writable({
    write(parte: Buffer, _, pronto) {
      try {
        const linhas = (resto + texto.write(parte)).split("\n");
        resto = linhas.pop()!;
        for (const linha of linhas) {
          const valores = linha.split("\t");
          if (posicoes) {
            cada(...(posicoes.map((p) => valores[p]) as [string, ...string[]]));
            continue;
          }
          posicoes = colunas.map((c) => valores.indexOf(c));
          if (posicoes.includes(-1)) {
            throw new ErroDeCatalogo(
              "O IMDb mudou o formato dos arquivos. O app precisa mudar junto.",
            );
          }
        }
        pronto();
      } catch (erro) {
        pronto(erro as Error);
      }
    },
  });

  // O gzip confere o fim do arquivo: um download cortado vira erro, não um catálogo pela metade.
  await pipeline(receber(url, aoReceber), createGunzip(), separar);
}

/** Um pedaço de texto segura na memória o bloco inteiro de onde saiu. A cópia solta o bloco. */
const soltar = (texto: string) => Buffer.from(texto).toString();

const numero = (codigo: string) => Number(codigo.slice(2));

/** Baixa e junta os três arquivos. O que não entra no catálogo é descartado na hora. */
async function juntar(origem: string, aoAndar: (porcento: number) => void) {
  const respostas = await Promise.all(
    ARQUIVOS.map((nome) => pedir(endereco(origem, nome), { method: "HEAD" })),
  );
  const total = respostas.reduce((s, r) => s + Number(r.headers.get("content-length")), 0);
  const quando = Date.parse(respostas[1].headers.get("last-modified") ?? "") || Date.now();
  let recebido = 0;
  const receber = (bytes: number) => {
    recebido += bytes;
    // O último ponto fica para a gravação, que vem depois.
    if (total) aoAndar(Math.min(99, Math.floor((recebido / total) * 99)));
  };

  const votos = new Map<number, number>();
  await ler(
    endereco(origem, "title.ratings"),
    ["tconst", "numVotes"],
    (codigo, n) => {
      if (Number(n) >= MINIMO_DE_VOTOS) votos.set(numero(codigo), Number(n));
    },
    receber,
  );

  const obras = new Map<number, Obra>();
  await ler(
    endereco(origem, "title.basics"),
    [
      "tconst",
      "titleType",
      "primaryTitle",
      "originalTitle",
      "isAdult",
      "startYear",
      "endYear",
      "runtimeMinutes",
      "genres",
    ],
    (codigo, tipo, internacional, original, adulto, ano, fim, duracao, generos) => {
      const id = numero(codigo);
      const quantos = votos.get(id);
      if (!quantos || !(tipo in SERIE) || adulto !== "0") return;
      obras.set(id, {
        serie: SERIE[tipo],
        internacional: soltar(internacional),
        original: soltar(original),
        ano: Number(ano) || null,
        fim: Number(fim) || null,
        duracao: Number(duracao) || null,
        generos: generos === "\\N" ? null : soltar(generos),
        votos: quantos,
        outros: [],
      });
    },
    receber,
  );
  votos.clear();

  await ler(
    endereco(origem, "title.akas"),
    ["titleId", "title", "region", "types"],
    (codigo, nome, regiao, tipos) => {
      if (regiao !== "BR" && regiao !== "PT") return;
      const obra = obras.get(numero(codigo));
      if (!obra) return;
      const titulo = soltar(nome);
      obra.outros.push(titulo);
      const oficial = tipos === "imdbDisplay";
      if (regiao === "BR" && (!obra.brasileiro || (oficial && !obra.oficial))) {
        obra.brasileiro = titulo;
        obra.oficial = oficial;
      }
    },
    receber,
  );
  return { obras, quando };
}

function gravar(arquivo: string, obras: Map<number, Obra>, quando: number) {
  const db = new Database(arquivo);
  try {
    // Se algo falhar, o arquivo inteiro é jogado fora: não precisa de diário.
    db.pragma("journal_mode = OFF");
    db.pragma("synchronous = OFF");
    // "nomes" tem todos os títulos já simplificados, um por linha, também com os números em algarismos.
    db.exec(`
      create table obras (
        id integer primary key, serie integer not null, titulo text not null, original text,
        ano integer, votos integer not null, nomes text not null,
        fim integer, duracao integer, generos text
      );
      create virtual table busca using fts5(
        nomes, content='obras', content_rowid='id', prefix='1 2 3'
      );
      create table sobre (quando integer not null, total integer not null);
    `);
    const inserir = db.prepare("insert into obras values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
    let total = 0;
    db.transaction(() => {
      for (const [id, obra] of obras) {
        const titulo = obra.brasileiro ?? obra.internacional;
        const nomes = new Set(
          [titulo, ...obra.outros, obra.internacional, obra.original].flatMap((n) => {
            const termos = palavras(n);
            return [termos.join(" "), comAlgarismos(termos).join(" ")];
          }),
        );
        nomes.delete("");
        if (!nomes.size) continue;
        const original = obra.original === titulo ? null : obra.original;
        const { serie, ano, votos, fim, duracao, generos } = obra;
        const juntos = [...nomes].join("\n");
        inserir.run(id, serie, titulo, original, ano, votos, juntos, fim, duracao, generos);
        total++;
      }
      db.exec("insert into busca(busca) values ('rebuild')");
      db.prepare("insert into sobre values (?, ?)").run(quando, total);
    })();
    if (!total) throw new ErroDeCatalogo("Os arquivos do IMDb vieram vazios. Tente mais tarde.");
    db.pragma(`user_version = ${FORMATO_DO_CATALOGO}`);
    return total;
  } finally {
    db.close();
  }
}

function estaVivo(pid: number) {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

/** Apaga restos de montagens interrompidas. Se outra ainda estiver andando, para aqui. */
function limparRestos(destino: string) {
  const pasta = path.dirname(destino);
  const inicio = `${path.basename(destino)}.`;
  for (const nome of fs.readdirSync(pasta)) {
    const pid =
      nome.startsWith(inicio) && Number(nome.slice(inicio.length).match(/^(\d+)\.parcial/)?.[1]);
    if (!pid) continue;
    if (pid !== process.pid && estaVivo(pid)) {
      throw new ErroDeCatalogo("O catálogo já está sendo baixado.");
    }
    fs.rmSync(path.join(pasta, nome), { force: true });
  }
}

/** No Windows a troca falha enquanto alguém lê o antigo, o que dura milésimos de segundo. */
async function trocar(parcial: string, destino: string) {
  for (let vez = 1; ; vez++) {
    try {
      return fs.renameSync(parcial, destino);
    } catch (erro) {
      if (vez === 50) throw erro;
      await new Promise((pronto) => setTimeout(pronto, 100));
    }
  }
}

/** O catálogo em uso só é substituído no fim, quando o novo está completo. */
export async function montar(
  destino: string,
  { origem = ORIGEM, aoAndar = () => {} }: { origem?: string; aoAndar?: (p: number) => void } = {},
) {
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  limparRestos(destino);
  const parcial = `${destino}.${process.pid}.parcial`;
  fs.writeFileSync(parcial, "");
  try {
    let ultimo = -1;
    const { obras, quando } = await juntar(origem, (porcento) => {
      if (porcento !== ultimo) aoAndar((ultimo = porcento));
    });
    const total = gravar(parcial, obras, quando);
    await trocar(parcial, destino);
    return { total, quando };
  } catch (erro) {
    if (erro instanceof ErroDeCatalogo) throw erro;
    if ((erro as NodeJS.ErrnoException).code === "ENOSPC") {
      throw new ErroDeCatalogo("Falta espaço no disco para o catálogo.");
    }
    throw new ErroDeCatalogo("O download parou no meio. Confira a internet e tente de novo.", {
      cause: erro,
    });
  } finally {
    fs.rmSync(parcial, { force: true });
  }
}

if (import.meta.main) {
  // O app também lê este arquivo, que pode mudar o lugar do banco.
  if (fs.existsSync(".env.local")) process.loadEnvFile(".env.local");
  const peloApp = Boolean(process.send);
  // Se o app fechar, a montagem para junto.
  const parar = () => process.exit(1);
  process.on("disconnect", parar);

  const aoAndar = (porcento: number) => {
    if (peloApp) process.send!({ porcento });
    else process.stdout.write(`\rBaixando o catálogo do IMDb: ${porcento}%`);
  };
  montar(arquivoDoCatalogo(), { origem: process.env.CATALOGO_ORIGEM, aoAndar })
    .then(({ total }) => {
      if (!peloApp) console.log(`\nCatálogo pronto, com ${total.toLocaleString("pt-BR")} títulos.`);
    })
    .catch((erro: Error) => {
      if (peloApp) process.send!({ erro: erro.message });
      else console.error(`\n${erro.message}`, erro.cause ?? "");
      process.exitCode = 1;
    })
    .finally(() => {
      // Daqui em diante, desligar do app é o fim normal.
      process.off("disconnect", parar);
      if (peloApp) process.disconnect();
    });
}
