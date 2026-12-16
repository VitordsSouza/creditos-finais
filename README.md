# Créditos Finais

Notas e tier lists de filmes, séries e jogos.

O que é, em que pé está e o plano de etapas: [PROJETO.md](PROJETO.md).

## Rodar

Precisa do [Node.js](https://nodejs.org) 24.15 ou mais novo. Na pasta do projeto:

```
npm install
npm run build
npm start
```

Abra http://localhost:3000. O app funciona enquanto o terminal estiver aberto, e só neste computador:
outros aparelhos da rede não conseguem acessar. Nas próximas vezes, basta `npm start`.

## Busca automática

Filmes e séries vêm do TMDB. Crie uma chave gratuita em https://www.themoviedb.org/settings/api e cole o
"API Read Access Token" em `.env.local`:

```
TMDB_TOKEN=seu-token
```

Jogos vêm do IGDB, que usa uma credencial da Twitch. Com a verificação em duas etapas ligada na
conta, registre um aplicativo em https://dev.twitch.tv/console/apps (URL de redirecionamento
`http://localhost`, tipo de cliente confidencial), gere um segredo e cole os dois em `.env.local`:

```
IGDB_CLIENT_ID=seu-id
IGDB_CLIENT_SECRET=seu-segredo
```

Depois de mudar o `.env.local`, feche o app (Ctrl+C) e rode `npm start` de novo. Sem as chaves o app
funciona igual, só que preenchendo à mão.

## Dados

Tudo fica em `data/ranking.db` (SQLite), criado na primeira visita. Essa pasta não vai para o git.

```
npm run copia             # guarda uma cópia em backups/
npm run restaurar         # mostra as cópias
npm run restaurar ultima  # volta para a última cópia
```

A cópia pode ser feita com o app aberto. Antes de restaurar, a coleção atual também é copiada, então dá para
voltar atrás. As cópias ficam no mesmo computador: leve uma para outro lugar de vez em quando.

Quando uma versão nova muda a estrutura do banco, o app guarda uma cópia sozinho antes, em
`backups/antes-de-atualizar-….db`.

As capas ficam em `data/capas/` e não entram nas cópias: o app baixa de novo quando precisa.

## Desenvolver

`npm run dev` abre o app atualizando a cada mudança no código. Antes de registrar uma mudança:

```
npm run conferir
```

Confere tipos, lint, formatação, regras e os caminhos principais no navegador, sempre com um banco de teste.
Na primeira vez, baixe o navegador usado nos testes (uns 130 MB): `npx playwright install --only-shell chromium`.

Mudou `src/db/schema.ts`? Rode `npm run db:generate`. A migração é aplicada quando o app reinicia.
Leia o SQL gerado antes: um campo obrigatório novo precisa de um valor padrão escrito à mão, como em
`drizzle/0001_vinculos_e_datas.sql`.

## Onde mexer

- Cores: as 4 primeiras variáveis de `src/app/globals.css`
- Tela inicial: `src/app/page.tsx`; topo: `src/components/topo.tsx`
- Tiers, tipos e filtros: `src/lib/dominio.ts`
- Regras das posições nas tier lists: `src/lib/quadro.ts`
- Regras de item repetido: `src/lib/repetidos.ts`
- Busca automática: `src/lib/tmdb.ts` e `src/lib/igdb.ts`
- Testes: `testes/regras` e `testes/navegador`
