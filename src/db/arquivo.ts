// Onde ficam os arquivos da coleção. Usado pelo app e pelos comandos de cópia de segurança, que
// rodam fora do Next: não importe nada do app aqui.
import path from "node:path";

export function arquivoDoBanco() {
  return process.env.BANCO_ARQUIVO ?? path.join(process.cwd(), "data", "ranking.db");
}

/** Na raiz do projeto, ou ao lado do banco quando ele está em outro lugar. */
export function pastaDeCopias() {
  const banco = process.env.BANCO_ARQUIVO;
  return path.join(banco ? path.dirname(banco) : process.cwd(), "backups");
}

export function pastaDeCapas() {
  return path.join(path.dirname(arquivoDoBanco()), "capas");
}

/** Filmes e séries do IMDb. Fora das cópias de segurança, porque pode ser baixado de novo. */
export function arquivoDoCatalogo() {
  return path.join(path.dirname(arquivoDoBanco()), "catalogo.db");
}

/** Aumente quando a estrutura do catálogo mudar: o app passa a pedir um novo. */
export const FORMATO_DO_CATALOGO = 1;

/** Ex.: colecao-2026-12-16-153045-123.db. Ordena sozinho e não tem caractere proibido no Windows. */
export function nomeDeCopia(motivo: string, d = new Date()) {
  const n = (valor: number, casas = 2) => String(valor).padStart(casas, "0");
  return (
    `${motivo}-${d.getFullYear()}-${n(d.getMonth() + 1)}-${n(d.getDate())}-` +
    `${n(d.getHours())}${n(d.getMinutes())}${n(d.getSeconds())}-${n(d.getMilliseconds(), 3)}.db`
  );
}
