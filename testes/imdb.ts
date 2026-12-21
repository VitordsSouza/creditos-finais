// Um IMDb de mentira, com poucos títulos, para os testes nunca baixarem o de verdade.
import http from "node:http";
import type { AddressInfo } from "node:net";
import { gzipSync } from "node:zlib";

const tabela = (linhas: string[][]) => linhas.map((l) => l.join("\t")).join("\n") + "\n";

// código, tipo, internacional, original, adulto, ano, votos
const OBRAS = [
  ["tt0068646", "movie", "The Godfather", "The Godfather", "0", "1972", "2000000"],
  ["tt0071562", "movie", "The Godfather Part II", "The Godfather Part II", "0", "1974", "1400000"],
  ["tt0087182", "movie", "Dune", "Dune", "0", "1984", "190000"],
  ["tt1160419", "movie", "Dune: Part One", "Dune: Part One", "0", "2021", "900000"],
  ["tt0317248", "movie", "City of God", "Cidade de Deus", "0", "2002", "800000"],
  [
    "tt0232500",
    "movie",
    "The Fast and the Furious",
    "The Fast and the Furious",
    "0",
    "2001",
    "430000",
  ],
  ["tt0038650", "movie", "It's a Wonderful Life", "It's a Wonderful Life", "0", "1946", "500000"],
  ["tt5000001", "tvSeries", "Grande Família", "Eskiya", "0", "2015", "9000"],
  ["tt0264235", "tvSeries", "A Grande Família", "A Grande Família", "0", "2001", "1500"],
  ["tt10919420", "tvSeries", "Squid Game", "Ojing-eo geim", "0", "2021", "700000"],
  ["tt9000001", "tvEpisode", "Dune Episode", "Dune Episode", "0", "2020", "5000"],
  ["tt9000002", "movie", "Dune Adult", "Dune Adult", "1", "2020", "5000"],
  ["tt9000003", "movie", "Dune Obscure", "Dune Obscure", "0", "2020", "24"],
  ["tt9000004", "movie", "Dune Yearless", "Dune Yearless", "0", "\\N", "25"],
];

// fim, duração, gêneros
const DETALHES: Record<string, string[]> = {
  tt0068646: ["\\N", "175", "Crime,Drama"],
  tt10919420: ["2025", "55", "Action,Drama,Thriller"],
  tt0317248: ["\\N", "130", "Crime,Drama,Unknown-Genre"],
};

const NOMES = [
  ["tt0068646", "O Padrinho", "PT", "imdbDisplay"],
  ["tt0068646", "Chefão", "BR", "alternative"],
  ["tt0068646", "O Poderoso Chefão", "BR", "imdbDisplay"],
  ["tt0068646", "Der Pate", "DE", "imdbDisplay"],
  ["tt0071562", "O Poderoso Chefão: Parte II", "BR", "imdbDisplay"],
  ["tt0087182", "Duna", "BR", "imdbDisplay"],
  ["tt1160419", "Duna: Parte Um", "BR", "\\N"],
  ["tt0317248", "Cidade de Deus", "BR", "imdbDisplay"],
  ["tt0232500", "Velozes & Furiosos", "BR", "imdbDisplay"],
  ["tt0038650", "A Felicidade Não se Compra", "BR", "imdbDisplay"],
  ["tt10919420", "Round 6", "BR", "imdbDisplay"],
];

export const ARQUIVOS: Record<string, string> = {
  "title.ratings": tabela([
    ["tconst", "averageRating", "numVotes"],
    ...OBRAS.map((o) => [o[0], "8.0", o[6]]),
  ]),
  "title.basics": tabela([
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
    ...OBRAS.map((o) => [...o.slice(0, 6), ...(DETALHES[o[0]] ?? ["\\N", "\\N", "\\N"])]),
  ]),
  "title.akas": tabela([
    ["titleId", "ordering", "title", "region", "language", "types"],
    ...NOMES.map(([id, titulo, regiao, tipos], i) => [id, `${i}`, titulo, regiao, "\\N", tipos]),
  ]),
};

type Opcoes = {
  porta?: number;
  arquivos?: Partial<typeof ARQUIVOS>;
  /** Responde a um pedido no lugar do servidor. Devolve true se respondeu. */
  interferir?: (
    pedido: http.IncomingMessage,
    resposta: http.ServerResponse,
    corpo: Buffer,
  ) => boolean;
};

export async function abrirImdb({ porta = 0, arquivos = {}, interferir }: Opcoes = {}) {
  const pedidos: string[] = [];
  const servidor = http.createServer((pedido, resposta) => {
    const nome = pedido.url!.slice(1).replace(".tsv.gz", "");
    const corpo = gzipSync(arquivos[nome] ?? ARQUIVOS[nome]);
    pedidos.push(`${pedido.method} ${nome} ${pedido.headers.range ?? ""}`.trim());
    if (interferir?.(pedido, resposta, corpo)) return;
    const inicio = Number(pedido.headers.range?.match(/\d+/)?.[0] ?? 0);
    resposta.writeHead(inicio ? 206 : 200, {
      "Content-Length": corpo.length - inicio,
      "Last-Modified": "Tue, 15 Dec 2026 12:00:00 GMT",
      ETag: '"1"',
    });
    resposta.end(pedido.method === "HEAD" ? undefined : corpo.subarray(inicio));
  });
  await new Promise<void>((pronto) => servidor.listen(porta, "127.0.0.1", pronto));
  return {
    origem: `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`,
    pedidos,
    fechar: () => {
      servidor.closeAllConnections();
      return new Promise((pronto) => servidor.close(pronto));
    },
  };
}
