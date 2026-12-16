import os from "node:os";
import path from "node:path";

export const PORTA = 3110;
export const ENDERECO = `http://127.0.0.1:${PORTA}`;

/** Fica na pasta temporária do sistema, longe da coleção de verdade. */
export const BANCO_DE_TESTE = path.join(os.tmpdir(), "creditos-finais-testes", "ranking.db");
