import path from "node:path";
import { defineConfig } from "vitest/config";

const daqui = (caminho: string) => path.resolve(import.meta.dirname, caminho);

export default defineConfig({
  resolve: {
    alias: {
      "@": daqui("src"),
      // Só existe dentro do Next; aqui não há navegador para proteger.
      "server-only": daqui("testes/regras/vazio.ts"),
    },
  },
  test: {
    include: ["testes/regras/**/*.test.ts"],
    // Nunca o banco de verdade: cada teste usa um novo, só na memória.
    env: { BANCO_ARQUIVO: ":memory:" },
    unstubGlobals: true,
    unstubEnvs: true,
  },
});
