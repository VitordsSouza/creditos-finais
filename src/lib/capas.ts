import "server-only";
import { createHash, randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

const DIA = 24 * 60 * 60 * 1000;
/** Os termos do TMDB não deixam guardar nada por mais de 6 meses; 180 dias é sempre menos que isso. */
export const RENOVAR_COM = 150 * DIA;
export const APAGAR_COM = 180 * DIA;
const TAMANHO_MAXIMO = 5 * 1024 * 1024;

export type CapaGuardada = { imagem: Buffer; formato: string };

/** O conteúdo é que diz se é imagem: o nome e o cabeçalho que o site manda podem estar errados. */
function descobrirFormato(b: Buffer) {
  const texto = (de: number, ate: number) => b.toString("latin1", de, ate);
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (texto(0, 8) === "\x89PNG\r\n\x1a\n") return "image/png";
  if (texto(0, 4) === "GIF8") return "image/gif";
  if (texto(0, 4) === "RIFF" && texto(8, 12) === "WEBP") return "image/webp";
  if (texto(4, 12) === "ftypavif") return "image/avif";
  return null;
}

// O nome do arquivo sai do link, então trocar o link de um item já aponta para outra capa.
export const nomeDoArquivo = (url: string) => createHash("sha256").update(url).digest("hex");

async function baixar(url: string, arquivo: string): Promise<CapaGuardada | null> {
  try {
    const resposta = await fetch(url, { signal: AbortSignal.timeout(8000), cache: "no-store" });
    if (!resposta.ok || !resposta.body) return null;

    const partes: Uint8Array[] = [];
    let total = 0;
    for await (const parte of resposta.body) {
      total += parte.length;
      if (total > TAMANHO_MAXIMO) return null;
      partes.push(parte);
    }
    const imagem = Buffer.concat(partes);
    const formato = descobrirFormato(imagem);
    if (!formato) return null;

    // Grava com outro nome e só então troca, para nunca servir uma capa pela metade.
    const parcial = `${arquivo}.${randomUUID()}.parcial`;
    await fs.mkdir(path.dirname(arquivo), { recursive: true });
    await fs.writeFile(parcial, imagem);
    await fs.rename(parcial, arquivo).catch(() => fs.rm(parcial, { force: true }));
    return { imagem, formato };
  } catch {
    return null;
  }
}

const baixando = new Map<string, Promise<CapaGuardada | null>>();

/** Várias telas pedindo a mesma capa esperam um download só. */
function baixarUmaVez(url: string, arquivo: string) {
  const emCurso = baixando.get(arquivo);
  if (emCurso) return emCurso;
  const novo = baixar(url, arquivo).finally(() => baixando.delete(arquivo));
  baixando.set(arquivo, novo);
  return novo;
}

/** Nulo quando não há cópia válida e o site de origem não entregou uma imagem. */
export async function obterCapa(
  pasta: string,
  url: string,
  agora = Date.now(),
): Promise<CapaGuardada | null> {
  const arquivo = path.join(pasta, nomeDoArquivo(url));
  const ficha = await fs.stat(arquivo).catch(() => null);
  if (ficha) {
    const idade = agora - ficha.mtimeMs;
    if (idade < APAGAR_COM) {
      const imagem = await fs.readFile(arquivo).catch(() => null);
      const formato = imagem && descobrirFormato(imagem);
      if (imagem && formato) {
        // A capa atual já serve; a renovação acontece sem fazer ninguém esperar.
        if (idade >= RENOVAR_COM) void baixarUmaVez(url, arquivo);
        return { imagem, formato };
      }
    }
    await fs.rm(arquivo, { force: true }).catch(() => {});
  }
  return baixarUmaVez(url, arquivo);
}

/** Apaga as vencidas, as que ninguém usa mais e os restos de downloads interrompidos. */
export async function limparCapas(pasta: string, urlsEmUso: string[], agora = Date.now()) {
  const emUso = new Set(urlsEmUso.map(nomeDoArquivo));
  const arquivos = await fs.readdir(pasta).catch(() => []);
  for (const nome of arquivos) {
    const arquivo = path.join(pasta, nome);
    const ficha = await fs.stat(arquivo).catch(() => null);
    if (!ficha) continue;
    const idade = agora - ficha.mtimeMs;
    // Menos de um dia pode ser um download em curso ou um item que acabou de ser salvo.
    if (idade >= APAGAR_COM || (!emUso.has(nome) && idade >= DIA)) {
      await fs.rm(arquivo, { force: true }).catch(() => {});
    }
  }
}

const global = globalThis as unknown as { __capasLimpasEm?: number };

/**
 * Chamada a cada visita à coleção; trabalha no máximo uma vez por dia. Limpa também os detalhes das obras, que
 * seguem as mesmas idades.
 */
export function limparCapasDoDia(
  pasta: string,
  urlsEmUso: string[],
  detalhes?: { pasta: string; emUso: string[] },
) {
  if (Date.now() - (global.__capasLimpasEm ?? 0) < DIA) return;
  global.__capasLimpasEm = Date.now();
  void limparCapas(pasta, urlsEmUso).catch((erro) => console.error("Limpeza das capas:", erro));
  if (detalhes)
    void limparCapas(detalhes.pasta, detalhes.emUso).catch((erro) =>
      console.error("Limpeza dos detalhes:", erro),
    );
}
