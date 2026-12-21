import { comProblemas, ErroDeBusca, pedir, type Achado } from "./busca";

// Ficam de fora DLC, pacote, mod, episódio, temporada, fork e atualização.
const TIPOS_DE_JOGO = {
  principal: 0,
  expansao: 2,
  expansaoIndependente: 4,
  remake: 8,
  remaster: 9,
  versaoExpandida: 10,
  port: 11,
};

type Jogo = {
  id: number;
  name: string;
  /** Segundos desde 1970. */
  first_release_date?: number;
  cover?: { image_id: string };
};

type Credenciais = { id: string; segredo: string };

const RECUSADA = "Confira o IGDB_CLIENT_ID e o IGDB_CLIENT_SECRET no arquivo .env.local.";

// O token da Twitch vale por semanas, então é reaproveitado entre as buscas.
let guardado: { dono: string; token: string; venceEm: number } | undefined;

async function obterToken({ id, segredo }: Credenciais) {
  const dono = `${id}:${segredo}`;
  if (guardado?.dono === dono && guardado.venceEm > Date.now()) return guardado.token;

  const resposta = await pedir("IGDB", "https://id.twitch.tv/oauth2/token", {
    method: "POST",
    body: new URLSearchParams({
      client_id: id,
      client_secret: segredo,
      grant_type: "client_credentials",
    }),
  });
  // A Twitch responde 400 para id desconhecido e 403 para segredo errado.
  if ([400, 401, 403].includes(resposta.status)) {
    throw new ErroDeBusca(`A Twitch recusou a credencial do IGDB. ${RECUSADA}`);
  }
  if (!resposta.ok) throw comProblemas("IGDB");

  const { access_token, expires_in } = (await resposta.json()) as {
    access_token: string;
    expires_in: number;
  };
  // Um minuto de folga para não usar um token que vence no meio do caminho.
  guardado = { dono, token: access_token, venceEm: Date.now() + (expires_in - 60) * 1000 };
  return access_token;
}

async function consultar(credenciais: Credenciais, consulta: string) {
  return pedir("IGDB", "https://api.igdb.com/v4/games", {
    method: "POST",
    headers: {
      "Client-ID": credenciais.id,
      Authorization: `Bearer ${await obterToken(credenciais)}`,
    },
    body: consulta,
  });
}

function credenciais(): Credenciais | null {
  const id = process.env.IGDB_CLIENT_ID?.trim();
  const segredo = process.env.IGDB_CLIENT_SECRET?.trim();
  return id && segredo ? { id, segredo } : null;
}

export const temIgdb = () => credenciais() !== null;

/** Cada linha vira um comando da consulta. */
async function pedirAoIgdb(credenciais: Credenciais, linhas: string[]) {
  const consulta = linhas.map((linha) => `${linha};`).join(" ");
  let resposta = await consultar(credenciais, consulta);
  if (resposta.status === 401) {
    // O token pode ter sido cancelado antes do prazo: pede outro e tenta mais uma vez.
    guardado = undefined;
    resposta = await consultar(credenciais, consulta);
  }
  if (resposta.status === 401) throw new ErroDeBusca(`O IGDB recusou a credencial. ${RECUSADA}`);
  if (!resposta.ok) throw comProblemas("IGDB");
  return resposta;
}

export async function buscarNoIgdb(texto: string): Promise<Achado[]> {
  const chave = credenciais();
  if (!chave) {
    throw new ErroDeBusca(
      "A busca está desligada: falta a credencial do IGDB no arquivo .env.local. Dá para preencher à mão.",
    );
  }

  const resposta = await pedirAoIgdb(chave, [
    // Aspas e barras encerrariam o texto da busca antes da hora.
    `search "${texto.replace(/["\\]/g, " ")}"`,
    "fields name, first_release_date, cover.image_id",
    // version_parent vazio tira as edições especiais, que repetem o mesmo jogo.
    `where version_parent = null & game_type = (${Object.values(TIPOS_DE_JOGO).join(",")})`,
    "limit 8",
  ]);
  const jogos = (await resposta.json()) as Jogo[];
  return jogos.map((j) => {
    const capa = (tamanho: string) =>
      j.cover
        ? `https://images.igdb.com/igdb/image/upload/${tamanho}/${j.cover.image_id}.jpg`
        : null;
    return {
      vinculo: { fonte: "igdb", codigo: String(j.id) },
      titulo: j.name,
      original: null,
      ano: j.first_release_date ? new Date(j.first_release_date * 1000).getUTCFullYear() : null,
      capaUrl: capa("t_cover_big_2x"),
      miniatura: capa("t_cover_small_2x"),
    };
  });
}

const GENEROS: Record<string, string> = {
  "Point-and-click": "Apontar e clicar",
  Fighting: "Luta",
  Shooter: "Tiro",
  Music: "Música",
  Platform: "Plataforma",
  Puzzle: "Quebra-cabeça",
  Racing: "Corrida",
  "Real Time Strategy (RTS)": "Estratégia em tempo real",
  "Role-playing (RPG)": "RPG",
  Simulator: "Simulação",
  Sport: "Esporte",
  Strategy: "Estratégia",
  "Turn-based strategy (TBS)": "Estratégia por turnos",
  Tactical: "Tática",
  "Hack and slash/Beat 'em up": "Pancadaria",
  "Quiz/Trivia": "Perguntas e respostas",
  Pinball: "Pinball",
  Adventure: "Aventura",
  Indie: "Independente",
  Arcade: "Arcade",
  "Visual Novel": "Romance visual",
  "Card & Board Game": "Cartas e tabuleiro",
  MOBA: "MOBA",
};

/** Gêneros, plataformas e o endereço do jogo no IGDB. Nulo sem a credencial ou sem o jogo. */
export async function detalhesNoIgdb(id: string) {
  const chave = credenciais();
  if (!chave || !/^\d+$/.test(id)) return null;
  const resposta = await pedirAoIgdb(chave, [
    "fields url, genres.name, platforms.name",
    `where id = ${id}`,
  ]);
  type Nome = { name: string };
  const [jogo] = (await resposta.json()) as { url?: string; genres?: Nome[]; platforms?: Nome[] }[];
  if (!jogo) return null;
  return {
    link: jogo.url ?? null,
    // Um gênero novo do IGDB aparece como veio até ganhar tradução.
    generos: jogo.genres?.map(({ name }) => GENEROS[name] ?? name) ?? [],
    plataformas: jogo.platforms?.map(({ name }) => name) ?? [],
  };
}
