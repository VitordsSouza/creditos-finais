import os from "node:os";
import path from "node:path";

export const PORTA = 3110;
export const ENDERECO = `http://127.0.0.1:${PORTA}`;

/** O IMDb de mentira, que cada teste do catálogo abre e fecha. */
export const PORTA_DO_IMDB = 3111;

/** A Steam de mentira, que cada teste dela abre e fecha. */
export const PORTA_DA_STEAM = 3112;

/** Fica na pasta temporária do sistema, longe da coleção de verdade. */
export const BANCO_DE_TESTE = path.join(os.tmpdir(), "creditos-finais-testes", "ranking.db");
export const CATALOGO_DE_TESTE = path.join(path.dirname(BANCO_DE_TESTE), "catalogo.db");
