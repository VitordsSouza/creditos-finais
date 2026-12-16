# Créditos Finais

Notas e tier lists de filmes, séries e jogos.

O que é, em que pé está e o plano de etapas: [PROJETO.md](PROJETO.md).

## Rodar

```
npm install
npm run dev
```

Abra http://localhost:3000.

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

Sem as chaves o app funciona igual, só que preenchendo à mão.

## Dados

Tudo fica em `data/ranking.db` (SQLite), criado na primeira visita. Essa pasta não vai para o git.
Para fazer backup, pare o app e copie a pasta `data`.

Mudou `src/db/schema.ts`? Rode `npm run db:generate`. A migração é aplicada quando o app reinicia.

## Onde mexer

- Cores: as 4 primeiras variáveis de `src/app/globals.css`
- Tiers, tipos e filtros: `src/lib/dominio.ts`
- Busca automática: `src/lib/tmdb.ts` e `src/lib/igdb.ts`
