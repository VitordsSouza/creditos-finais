import "server-only";
import { ErroDeBusca } from "./busca";
import type { JogoDaSteam } from "./jogos-da-steam";

/** Quantos jogos são consultados ao mesmo tempo. */
const JUNTOS = 8;
const POR_PEDIDO_DA_LOJA = 50;
const CAPAS = "https://shared.steamstatic.com/store_item_assets/";
/** Programas, como o Wallpaper Engine, vêm junto com os jogos. */
const PROGRAMA = 6;

const CONFIRA = "Confira o STEAM_KEY no arquivo .env.local.";
const FECHADO =
  "A Steam não mostrou os jogos desta conta. No seu perfil, em Privacidade, deixe “Detalhes dos jogos” como público. Confira também o STEAM_PERFIL.";

function conta() {
  const chave = process.env.STEAM_KEY?.trim();
  const perfil = process.env.STEAM_PERFIL?.trim();
  return chave && perfil ? { chave, perfil } : null;
}

export const temSteam = () => conta() !== null;

const comProblemas = () =>
  new ErroDeBusca("A Steam está com problemas agora. Espere um pouco e tente de novo.");

async function pedir(caminho: string, parametros: Record<string, string>, sinal: AbortSignal) {
  // Só os testes trocam o endereço.
  const url = new URL(caminho, process.env.STEAM_ORIGEM || "https://api.steampowered.com");
  url.search = new URLSearchParams(parametros).toString();
  try {
    const resposta = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.any([sinal, AbortSignal.timeout(15_000)]),
    });
    // Uma recusa vem como página, e não como dados.
    return { status: resposta.status, corpo: await resposta.json().catch(() => null) };
  } catch {
    throw new ErroDeBusca("A Steam não respondeu. Confira a internet e tente de novo.");
  }
}

async function pedirComChave<T>(
  caminho: string,
  parametros: Record<string, string>,
  sinal: AbortSignal,
) {
  const { status, corpo } = await pedir(caminho, parametros, sinal);
  if (status === 401 || status === 403) {
    throw new ErroDeBusca(`A Steam recusou a chave. ${CONFIRA}`);
  }
  const resposta = (corpo as { response?: T } | null)?.response;
  if (status !== 200 || !resposta) throw comProblemas();
  return resposta;
}

/** Aceita o link do perfil, o número da conta ou só o nome que aparece no link. */
async function acharPerfil(chave: string, perfil: string, sinal: AbortSignal) {
  const nome = perfil.match(/\/(?:id|profiles)\/([^/?#]+)/)?.[1] ?? perfil;
  if (/^\d{17}$/.test(nome)) return nome;
  const { steamid } = await pedirComChave<{ steamid?: string }>(
    "/ISteamUser/ResolveVanityURL/v1/",
    { key: chave, vanityurl: nome },
    sinal,
  );
  if (!steamid) {
    throw new ErroDeBusca(
      "A Steam não achou este perfil. Confira o STEAM_PERFIL no arquivo .env.local: é o link do seu perfil.",
    );
  }
  return steamid;
}

type NaLoja = {
  appid: number;
  success: number;
  type?: number;
  release?: { steam_release_date?: number; original_release_date?: number };
  assets?: { asset_url_format?: string; library_capsule?: string; library_capsule_2x?: string };
};

/** Ano e capa vêm da loja, sem chave. O que ela não responder fica sem ano e com a capa no endereço de sempre. */
async function lerLoja(codigos: number[], sinal: AbortSignal) {
  const partes: number[][] = [];
  for (let i = 0; i < codigos.length; i += POR_PEDIDO_DA_LOJA) {
    partes.push(codigos.slice(i, i + POR_PEDIDO_DA_LOJA));
  }
  const respostas = await Promise.all(
    partes.map(async (parte) => {
      const pedido = {
        ids: parte.map((appid) => ({ appid })),
        context: { language: "brazilian", country_code: "BR" },
        data_request: { include_assets: true, include_release: true },
      };
      const { corpo } = await pedir(
        "/IStoreBrowseService/GetItems/v1/",
        { input_json: JSON.stringify(pedido) },
        sinal,
      ).catch(() => ({ corpo: null }));
      return (corpo as { response?: { store_items?: NaLoja[] } } | null)?.response?.store_items;
    }),
  );
  const achados = respostas.flatMap((r) => r ?? []).filter((j) => j.success === 1);
  return new Map(achados.map((j) => [j.appid, j]));
}

function capaDe(codigo: number, assets: NaLoja["assets"]) {
  const arquivo = assets?.library_capsule_2x ?? assets?.library_capsule;
  return arquivo && assets?.asset_url_format
    ? CAPAS + assets.asset_url_format.replace("${FILENAME}", arquivo)
    : `${CAPAS}steam/apps/${codigo}/library_600x900_2x.jpg`;
}

function anoDe(release: NaLoja["release"]) {
  const segundos = release?.original_release_date || release?.steam_release_date;
  return segundos ? new Date(segundos * 1000).getUTCFullYear() : null;
}

/** Nulo quando o jogo não tem conquistas. */
async function lerConquistas(
  chave: string,
  perfil: string,
  codigo: number,
  sinal: AbortSignal,
): Promise<JogoDaSteam["conquistas"]> {
  const { corpo } = await pedir(
    "/ISteamUserStats/GetPlayerAchievements/v1/",
    { key: chave, steamid: perfil, appid: String(codigo) },
    sinal,
  );
  const dados = (
    corpo as {
      playerstats?: { success?: boolean; error?: string; achievements?: { achieved: number }[] };
    } | null
  )?.playerstats;
  if (dados?.success) {
    const todas = dados.achievements ?? [];
    return todas.length
      ? { feitas: todas.filter((c) => c.achieved === 1).length, total: todas.length }
      : null;
  }
  if (dados?.error && /no stats/i.test(dados.error)) return null;
  if (dados?.error && /not public/i.test(dados.error)) throw new PerfilFechado(FECHADO);
  throw comProblemas();
}

/** Vale para a conta inteira: não adianta perguntar dos outros jogos. */
class PerfilFechado extends ErroDeBusca {}

const esperar = (ms: number) => new Promise((pronto) => setTimeout(pronto, ms));

/** Os jogos já jogados da conta, com as conquistas. "aoAndar" conta quantos já foram consultados. */
export async function lerSteam(
  sinal: AbortSignal,
  aoAndar: (feitos: number, total: number) => void,
): Promise<JogoDaSteam[]> {
  const dono = conta();
  if (!dono) throw new ErroDeBusca("Falta o STEAM_KEY ou o STEAM_PERFIL no arquivo .env.local.");
  const { chave } = dono;
  const perfil = await acharPerfil(chave, dono.perfil, sinal);

  type Jogo = { appid: number; name?: string; playtime_forever?: number };
  const { games, game_count } = await pedirComChave<{ games?: Jogo[]; game_count?: number }>(
    "/IPlayerService/GetOwnedGames/v1/",
    {
      key: chave,
      steamid: perfil,
      include_appinfo: "true",
      include_played_free_games: "true",
    },
    sinal,
  );
  // Com o perfil fechado, a resposta vem vazia, sem nem dizer que são zero jogos.
  if (game_count === undefined) throw new ErroDeBusca(FECHADO);

  const jogados = (games ?? []).filter((j) => j.playtime_forever);
  const loja = await lerLoja(
    jogados.map((j) => j.appid),
    sinal,
  );
  const jogos = jogados.filter((j) => loja.get(j.appid)?.type !== PROGRAMA);

  const parar = new AbortController();
  const ate = AbortSignal.any([sinal, parar.signal]);
  const lidos: JogoDaSteam[] = [];
  const fila = jogos.values();
  aoAndar(0, jogos.length);

  async function atender() {
    for (const { appid, name, playtime_forever } of fila) {
      const perguntar = () => lerConquistas(chave, perfil, appid, ate);
      const desistir = (erro: unknown) => {
        if (erro instanceof PerfilFechado || ate.aborted) throw erro;
      };
      // "undefined" é a falta de resposta, depois de duas tentativas.
      const conquistas = await perguntar().catch(async (erro) => {
        desistir(erro);
        await esperar(1000);
        return perguntar().catch(desistir);
      });
      const naLoja = loja.get(appid);
      lidos.push({
        codigo: String(appid),
        titulo: name?.replace(/[™®©]/g, "").trim() || `Jogo ${appid}`,
        ano: anoDe(naLoja?.release),
        capaUrl: capaDe(appid, naLoja?.assets),
        minutos: playtime_forever ?? 0,
        conquistas: conquistas ?? null,
        semResposta: conquistas === undefined,
        platinado: !!conquistas && conquistas.feitas === conquistas.total,
      });
      aoAndar(lidos.length, jogos.length);
    }
  }
  try {
    await Promise.all(Array.from({ length: JUNTOS }, atender));
  } finally {
    // Se um parou por erro, os outros param também.
    parar.abort();
  }
  if (lidos.length && lidos.every((j) => j.semResposta)) throw comProblemas();
  return lidos;
}
