import { defineConfig, devices } from "@playwright/test";
import { BANCO_DE_TESTE, ENDERECO, PORTA } from "./testes/navegador/ambiente";

export default defineConfig({
  testDir: "testes/navegador",
  // Todos usam o mesmo banco de teste, então rodam um de cada vez.
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  reporter: "list",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: ENDERECO,
    locale: "pt-BR",
    trace: "retain-on-failure",
  },
  webServer: {
    // A versão final do app, igual à que a pessoa usa, em outra porta e com outro banco.
    command: `npm run build && npm run start -- -p ${PORTA}`,
    url: ENDERECO,
    timeout: 120_000,
    env: {
      BANCO_ARQUIVO: BANCO_DE_TESTE,
      // Em branco de propósito: os testes não gastam nem dependem das chaves de ninguém.
      TMDB_TOKEN: "",
      IGDB_CLIENT_ID: "",
      IGDB_CLIENT_SECRET: "",
    },
  },
});
