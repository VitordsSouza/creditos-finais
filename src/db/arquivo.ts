import path from "node:path";

/** Onde o banco fica. Usado pelo app e pelos comandos de cópia de segurança. */
export function arquivoDoBanco() {
  return process.env.BANCO_ARQUIVO ?? path.join(process.cwd(), "data", "ranking.db");
}
