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

Filmes e séries vêm de um catálogo no próprio computador, montado com os
[arquivos abertos do IMDb](https://developer.imdb.com/non-commercial-datasets/). Não precisa de chave: clique em
"Baixar catálogo" na janela de adicionar, ou rode `npm run catalogo`. São 770 MB de download, que viram uns 65 MB no
disco. Para trazer os lançamentos, use "Atualizar" no rodapé. O computador não pode entrar em espera durante o download.

As capas das séries vêm do TVmaze, sem chave. Para ter também as dos filmes, peça uma chave gratuita do OMDb em
https://www.omdbapi.com/apikey.aspx e cole em `.env.local`:

```
OMDB_KEY=sua-chave
```

O TMDB é opcional e tem capas em português. Se houver uma chave dele, ele passa na frente. Ela é criada em
https://www.themoviedb.org/settings/api, e o que se cola é o "API Read Access Token":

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

Para trazer os jogos e as platinas da Steam, peça uma chave gratuita em https://steamcommunity.com/dev/apikey (domínio
`localhost`; a Steam só a dá a contas que já gastaram 5 dólares na loja). No seu perfil, em Privacidade, deixe "Detalhes dos
jogos" como público. Cole a chave e o link do seu perfil em `.env.local`, e use "Trazer da Steam" na página Jogos:

```
STEAM_KEY=sua-chave
STEAM_PERFIL=https://steamcommunity.com/id/seu-nome
```

O app só lê a sua conta. Nada entra na coleção sem você escolher.

Depois de mudar o `.env.local`, feche o app (Ctrl+C) e rode `npm start` de novo. As capas que
faltavam nos filmes e séries do catálogo são procuradas na próxima visita. Sem a credencial do IGDB, os jogos são
preenchidos à mão.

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

As capas (`data/capas/`) e o catálogo (`data/catalogo.db`) não entram nas cópias, porque podem ser baixados de novo.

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
- Busca automática: `src/lib/catalogo.ts`, `src/lib/igdb.ts` e `src/lib/tmdb.ts`
- O que entra no catálogo: `scripts/catalogo.ts`
- De onde vêm as capas: `src/lib/capa-da-obra.ts`
- Testes: `testes/regras` e `testes/navegador`
