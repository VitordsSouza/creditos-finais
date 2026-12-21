import "server-only";
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { APAGAR_COM, nomeDoArquivo, RENOVAR_COM } from "./capas";

/**
 * Sinopse, duração, gêneros e plataformas de fora, guardados ao adicionar o item, para a ficha abrir sem internet.
 * Um arquivo por obra, com as mesmas idades das capas, por causa dos termos do TMDB e do IGDB.
 */
export async function lerDetalhes<T>(pasta: string, chave: string, agora = Date.now()) {
  const arquivo = path.join(pasta, nomeDoArquivo(chave));
  const ficha = await fs.stat(arquivo).catch(() => null);
  if (!ficha) return null;
  const idade = agora - ficha.mtimeMs;
  if (idade < APAGAR_COM) {
    try {
      return {
        dados: JSON.parse(await fs.readFile(arquivo, "utf8")) as T,
        velho: idade >= RENOVAR_COM,
      };
    } catch {
      // Arquivo estragado: é apagado e buscado de novo.
    }
  }
  await fs.rm(arquivo, { force: true }).catch(() => {});
  return null;
}

export async function guardarDetalhes(pasta: string, chave: string, dados: unknown) {
  const arquivo = path.join(pasta, nomeDoArquivo(chave));
  // Grava com outro nome e só então troca, para nunca ler um arquivo pela metade.
  const parcial = `${arquivo}.${randomUUID()}.parcial`;
  await fs.mkdir(pasta, { recursive: true });
  await fs.writeFile(parcial, JSON.stringify(dados));
  await fs.rename(parcial, arquivo).catch(() => fs.rm(parcial, { force: true }));
}
