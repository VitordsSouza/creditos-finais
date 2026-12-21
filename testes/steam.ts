// Uma Steam de mentira, com poucos jogos, para os testes nunca usarem a conta de ninguém.
import http from "node:http";
import type { AddressInfo } from "node:net";

type Jogo = {
  codigo: number;
  titulo: string;
  minutos: number;
  /** Feitas e total. Sem isto, o jogo não tem conquistas. */
  conquistas?: [number, number];
  /** Sem isto, a loja não conhece o jogo. */
  ano?: number;
  programa?: boolean;
};

export const CONTA = "76561190000000001";
export const CHAVE = "chave-de-teste";

export const JOGOS: Jogo[] = [
  { codigo: 10, titulo: "Celeste", minutos: 2460, conquistas: [30, 30], ano: 2018 },
  { codigo: 20, titulo: "Hades™", minutos: 5760, conquistas: [49, 49], ano: 2020 },
  { codigo: 30, titulo: "Stardew Valley", minutos: 9120, conquistas: [31, 49], ano: 2016 },
  { codigo: 40, titulo: "Jogo sem conquistas", minutos: 20, ano: 2011 },
  { codigo: 50, titulo: "God of War", minutos: 1800, conquistas: [12, 37], ano: 2022 },
  { codigo: 60, titulo: "Papel de parede", minutos: 9999, conquistas: [1, 17], programa: true },
  { codigo: 70, titulo: "Nunca aberto", minutos: 0, conquistas: [0, 5], ano: 2020 },
  { codigo: 80, titulo: "Fora da loja", minutos: 600, conquistas: [1, 5] },
];

type Opcoes = {
  porta?: number;
  jogos?: Jogo[];
  /** O perfil não mostra os jogos. */
  fechado?: boolean;
  /** Responde no lugar do servidor. Devolve true se respondeu. */
  interferir?: (url: URL, resposta: http.ServerResponse) => boolean;
};

export async function abrirSteam({ porta = 0, jogos = JOGOS, fechado, interferir }: Opcoes = {}) {
  const pedidos: URL[] = [];
  const servidor = http.createServer((pedido, resposta) => {
    const url = new URL(pedido.url!, "http://steam.test");
    const pergunta = url.searchParams;
    const responder = (corpo: unknown, status = 200) => {
      resposta.writeHead(status, { "Content-Type": "application/json" });
      resposta.end(JSON.stringify(corpo));
    };
    pedidos.push(url);
    if (interferir?.(url, resposta)) return;

    if (url.pathname.includes("GetItems")) {
      const { ids } = JSON.parse(pergunta.get("input_json")!) as { ids: { appid: number }[] };
      return responder({
        response: {
          store_items: ids.map(({ appid }) => {
            const jogo = jogos.find((j) => j.codigo === appid);
            if (!jogo?.ano && !jogo?.programa) return { id: appid, success: 15 };
            return {
              appid,
              success: 1,
              type: jogo.programa ? 6 : 0,
              release: { steam_release_date: Date.UTC(jogo.ano ?? 2016, 5) / 1000 },
              assets: {
                asset_url_format: `steam/apps/${appid}/\${FILENAME}?t=1`,
                library_capsule_2x: "abc/capa_2x.jpg",
              },
            };
          }),
        },
      });
    }

    if (pergunta.get("key") !== CHAVE) {
      resposta.writeHead(403, { "Content-Type": "text/html" });
      return resposta.end("<h1>Forbidden</h1>");
    }
    if (url.pathname.includes("ResolveVanityURL")) {
      const achou = pergunta.get("vanityurl") === "fulano";
      return responder({ response: achou ? { steamid: CONTA, success: 1 } : { success: 42 } });
    }
    if (url.pathname.includes("GetOwnedGames")) {
      const games = jogos.map((j) => ({
        appid: j.codigo,
        name: j.titulo,
        playtime_forever: j.minutos,
      }));
      return responder({ response: fechado ? {} : { game_count: games.length, games } });
    }
    const jogo = jogos.find((j) => j.codigo === Number(pergunta.get("appid")));
    if (!jogo?.conquistas) {
      const error = "Requested app has no stats";
      return responder({ playerstats: { error, success: false } }, 400);
    }
    const [feitas, total] = jogo.conquistas;
    responder({
      playerstats: {
        success: true,
        achievements: Array.from({ length: total }, (_, i) => ({ achieved: i < feitas ? 1 : 0 })),
      },
    });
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
