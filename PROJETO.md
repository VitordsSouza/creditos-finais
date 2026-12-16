# Créditos Finais: nota do projeto

Este arquivo conta o que é o projeto, em que pé está, o que vem a seguir e por que cada decisão foi
tomada. É atualizado no fim de cada etapa. Para instalar e rodar, veja o [README](README.md).

Última atualização: 16/12/2026. Próxima etapa: **3, Modelo de dados** (a combinar). As etapas 1 e 2 estão concluídas.

## O que é

Um site pessoal para guardar o que a pessoa terminou (filmes, séries e jogos; depois livros e HQs) e
avaliar de duas formas que não se misturam:

- **Nota individual**, de 0 a 10. Responde "quanto eu gostei disto?".
- **Tier list**, do S ao F. Responde "isto é melhor ou pior que aquilo?".

Mudar a posição em uma tier list nunca muda a nota. Jogos também podem ser marcados como completados
100% e ter uma tier list só deles.

Cada pessoa roda a sua própria cópia, no seu computador, com a sua coleção e as suas chaves. Não há login,
conta nem servidor central. O app é feito para o computador; em telas estreitas ele se ajusta, mas usar no
celular não faz parte da primeira versão.

## Situação hoje

O que existe é um protótipo que funciona, feito rápido para testar ideias. Cada parte ainda vai passar
pela sua etapa do plano.

| Parte | Situação | O que falta |
| --- | --- | --- |
| Coleção (página principal) | Funciona | Procurar dentro da coleção, testar com muitos itens |
| Adicionar e editar | Funciona | Aviso de item repetido |
| Busca de filmes e séries (TMDB) | Pronta, só testada com respostas simuladas | Chave e teste real |
| Busca de jogos (IGDB) | Pronta, só testada com respostas simuladas | Credencial e teste real |
| Ficha do item | Funciona | Revisão de conteúdo e desenho |
| Tier lists | Funcionam com mouse, botões e teclado | Renomear lista, conforto com muitos itens |
| Jogos 100% | Marcação manual | Steam |
| Livros e HQs | Não começou | Tudo |

Pontos fracos conhecidos da base:

- **O item não guarda de onde veio.** O código do TMDB ou do IGDB é descartado ao salvar. Sem ele não dá
  para evitar repetidos com segurança nem ligar um jogo à Steam.
- **A cópia de segurança é manual** e fica no mesmo computador. Se o disco falhar, as duas se perdem.
- **Falha ao criar uma tier list perde o nome digitado.** Se o app estiver fechado na hora, a tela de erro
  toma o lugar do formulário. O cadastro de itens não tem esse problema.
- **Alerta conhecido nas ferramentas.** O `npm audit` acusa 4 avisos moderados no `drizzle-kit`, usado só para
  criar migrações. O app em si não tem nenhum.
- **As capas ficam nos sites de origem.** Sem internet, ou se o endereço mudar, a imagem não aparece.

## Como trabalhamos

Uma etapa por vez. Nenhuma começa antes de a anterior ser aprovada, e todas seguem os mesmos passos:

1. **Combinar.** O que entra, o que fica de fora e quais escolhas dependem de quem é dono do projeto.
2. **Desenhar.** Em telas, uma proposta visual para aprovar antes do código final.
3. **Construir.** Só o que foi combinado. Ideias novas vão para a lista do fim, não para a etapa.
4. **Conferir.** Com a lista abaixo e com os critérios da própria etapa.
5. **Aprovar.** Uso de verdade por quem é dono do projeto. Ajustes entram aqui.
6. **Registrar.** Esta nota é atualizada: situação, decisões e diário.

Toda tela só está pronta quando:

- funciona em janela larga e estreita do computador, nos modos claro e escuro;
- dá para usar inteira pelo teclado, e arrastar sempre tem alternativa por botão;
- os textos têm contraste de pelo menos 4,5:1;
- os estados vazio, carregando, com erro e com muitos itens foram vistos, não só o caso ideal;
- os textos dizem o que aconteceu e o que fazer;
- tipos, lint, testes e build passam.

## Etapas

A ordem segue o custo de mudar depois. Dados e base vêm antes das telas porque, hoje, o banco só tem itens
de exemplo e pode ser refeito à vontade.

| # | Etapa | Resultado |
| --- | --- | --- |
| 1 | Definição | Decisões que mudam todo o resto |
| 2 | Base técnica | Mexer no projeto sem medo de perder nada |
| 3 | Modelo de dados | Estrutura que aguenta Steam, livros e HQs |
| 4 | Sistema visual | Regras de cor, letra, espaço e componentes |
| 5 | Adicionar e editar | Cadastrar um item em segundos |
| 6 | Coleção | Achar e rever qualquer coisa |
| 7 | Ficha do item | Tudo sobre um item em um lugar |
| 8 | Tier lists | Comparar com conforto em qualquer tela |
| 9 | Steam e jogos 100% | Jogos completados entram sozinhos |
| 10 | Acabamento e entrega | **Primeira versão**, pronta para outras pessoas |
| 11 | Livros e HQs | Os dois tipos que faltam |

### 1. Definição (concluída em 16/12/2026)

Definiu quem usa, onde usa, o que entra na primeira versão e o nome. O resultado está em
[Decisões tomadas](#decisões-tomadas).

### 2. Base técnica (concluída em 16/12/2026)

- Histórico no git, só neste computador.
- `npm run conferir` roda tudo: tipos, lint, formatação, 41 testes de regras e 15 no navegador.
- `npm run copia` e `npm run restaurar`, testados com o app aberto e com o banco apagado.
- O servidor só aceita conexões deste computador.
- Instalação testada em uma pasta limpa, só com o README. Ela falhava sem o Visual Studio; corrigido.
- Tela de erro com caminho de volta e ícone próprio.

### 3. Modelo de dados

- Guardar a origem do item (TMDB, IGDB, Steam ou manual) e o código dele lá.
- Guardar quando o item entrou e quando foi alterado.
- Decidir se existe situação além de "terminado", como "quero ver" ou "parei no meio".
- Decidir se rever ou rejogar cria um novo registro.
- Conferir se livros e HQs cabem sem mudar a estrutura de novo.

Pronta quando: o desenho foi aprovado, a migração roda em um banco vazio e em um com dados, e o mesmo
item não entra duas vezes sem aviso.

### 4. Sistema visual

A direção já está escolhida: capas geométricas dos anos 70, paleta Preto e areia, capas grandes e letras
pequenas. Aqui ela vira regra.

- Escala fixa de letras, espaços e tamanhos.
- Cada componente com todos os seus estados: botão, campo, capa, selo, janela, ficha.
- Uma página interna com todos eles lado a lado, nos dois modos.

Pronta quando: as telas atuais usam só o que está nessa página, sem medida solta.

### 5. Adicionar e editar

Vem antes da coleção porque é por aqui que entram os dados reais, usados para avaliar as outras telas.

- Busca testada com TMDB e IGDB de verdade, incluindo título incompleto e título em português.
- Aviso de item repetido.
- Dar nota com conforto, por mouse e por teclado.
- Desfazer uma exclusão.

Pronta quando: 20 itens reais foram cadastrados sem precisar corrigir nada à mão.

### 6. Coleção

- Procurar pelo título; combinar filtro e ordem, com a escolha mantida ao voltar.
- Desenho do primeiro uso, com a coleção vazia.
- Comportamento medido com 500 itens.

Pronta quando: qualquer item é achado em poucos segundos em uma coleção de 500.

### 7. Ficha do item

- Decidir se continua como painel lateral ou ganha página própria, com endereço que dá para enviar.
- Rever o que aparece: sinopse, duração, plataformas, posição em cada tier list.

Pronta quando: a ficha responde o que se quer saber sem abrir o formulário de edição.

### 8. Tier lists

- Rever o arraste e os atalhos de teclado com listas grandes.
- Renomear lista e mudar o que entra nela.
- Não perder o nome digitado quando criar a lista falhar.
- Classificar listas longas com conforto.
- Exportar como imagem para compartilhar.

Pronta quando: uma lista de 50 itens é montada do zero sem frustração.

### 9. Steam e jogos 100%

- Trazer os jogos da conta e descobrir quais têm todas as conquistas.
- Sempre mostrar o que vai entrar antes de salvar.
- O que foi marcado à mão nunca é sobrescrito.

Pronta quando: a conta real foi importada, conferida, e repetir a importação não cria repetidos.

### 10. Acabamento e entrega

- Revisão completa de acessibilidade e velocidade.
- Termos de uso do TMDB, do IGDB e da Steam conferidos para o uso final.
- Primeiro uso guiado: o app funciona sem nenhuma chave e explica como ligar cada busca.
- Como atualizar para uma versão nova sem perder a coleção.
- README testado por alguém que nunca viu o projeto.

Pronta quando: outra pessoa instala, usa e atualiza a própria cópia sem ajuda.

### 11. Livros e HQs

- Escolher de onde vêm os dados, com atenção à cobertura em português.
- Estampa própria para cada tipo, seguindo o sistema visual.

Pronta quando: os dois tipos funcionam em todas as telas que já existem.

## Decisões tomadas

| Data | Decisão | Motivo |
| --- | --- | --- |
| 16/12/2026 | Tier list separada da nota | São perguntas diferentes: uma avalia, a outra compara |
| 16/12/2026 | Banco local em SQLite, sem Supabase | Uso pessoal, e o plano gratuito do Supabase pausa projetos parados |
| 16/12/2026 | Paleta Preto e areia: `#ECD3B5`, `#8C5A2B`, `#E9E9E9`, `#000000` | Escolhida entre quatro. O marrom foi criado para completar as quatro cores |
| 16/12/2026 | Capas em grade com estampa dos anos 70 | Preferida à proposta "locadora", com os itens de lombada |
| 16/12/2026 | Letras pequenas, capas e espaços em tamanho cheio | O pedido de reduzir era só para as letras |
| 16/12/2026 | Filmes e séries pelo TMDB, jogos pelo IGDB | Preenchem título, ano e capa; o TMDB responde em português |
| 16/12/2026 | Chaves só no `.env.local`, usadas pelo servidor | Nunca chegam ao navegador nem ao código compartilhado |
| 16/12/2026 | Trabalhar por etapas, com aprovação entre elas | Cuidado em cada parte, em vez de tudo de uma vez |
| 16/12/2026 | Compartilhar é cada pessoa rodar a sua cópia | Sem login nem hospedagem; a coleção de cada um fica com ele |
| 16/12/2026 | Só no computador, por enquanto | Mais simples e seguro. Liberar o celular depois exige senha |
| 16/12/2026 | Primeira versão com filmes, séries, jogos e Steam (etapas 1 a 10) | Livros e HQs entram depois da entrega |
| 16/12/2026 | Testes sempre em um banco separado e sem as chaves | Nunca tocam na coleção nem gastam a cota de ninguém |
| 16/12/2026 | Scripts de instalação das dependências desligados (`.npmrc`) | Sem isso a instalação exigia o Visual Studio |
| 16/12/2026 | Nome: Créditos Finais | O que aparece quando um filme, série ou jogo termina |

## Decisões em aberto

| Pergunta | Etapa | Sugestão |
| --- | --- | --- |
| Guardar também o que ainda quer ver ou jogar? | 3 | Não na primeira versão, mas deixar espaço nos dados |
| Rever ou rejogar cria outro registro? | 3 | Não: um item, uma nota, que pode mudar |
| Guardar as capas no computador? | 3 | Sim, se a coleção precisar funcionar sem internet |

## Mapa do código

Next.js 16, React 19, TypeScript, Tailwind 4, SQLite com Drizzle e dnd-kit para arrastar.

| Onde | O que tem |
| --- | --- |
| `src/app/` | Páginas, estilos globais, ações que gravam no banco (`acoes.ts`) e a rota de busca (`api/buscar`) |
| `src/components/` | Telas e peças: coleção, ficha, formulário, quadro da tier list, capa |
| `src/lib/` | Regras do domínio (`dominio.ts`, `quadro.ts`) e integrações (`tmdb.ts`, `igdb.ts`) |
| `src/db/` | Estrutura do banco (`schema.ts`) e leituras (`consultas.ts`) |
| `drizzle/` | Migrações, aplicadas sozinhas quando o app abre |
| `data/` | O banco de dados. Pessoal, nunca compartilhar |
| `backups/` | Cópias de segurança do banco. Pessoais também |
| `scripts/` | Cópia e restauração do banco |
| `testes/` | `regras/`, rápidos e sem navegador, e `navegador/`, com o app de verdade |

Os nomes no código estão em português. Antes de mexer no Next.js, leia o `AGENTS.md`: esta versão mudou
bastante.

## Antes de compartilhar a pasta

Não compacte a pasta inteira: iriam junto as suas chaves (`.env.local`), a sua coleção (`data/`) e as cópias
dela (`backups/`). Este comando cria um zip só com o projeto, no estado do último registro no git:

```
git archive -o creditos-finais.zip HEAD
```

Se for publicar o repositório em vez do zip, lembre que o histórico mostra o nome e o e-mail de quem fez cada
registro.

## Ideias para depois

Nada aqui está prometido. Entra em uma etapa só se for combinado.

- Usar no celular, em casa ou fora.
- Estatísticas do ano.
- Comparar a nota com a posição nas tier lists e apontar contradições.

## Diário

- **16/12/2026.** Protótipo: coleção, notas, tier lists e quatro paletas. Visual dos anos 70, proposta
  "locadora" testada e descartada, paleta Preto e areia escolhida. Buscas do TMDB e do IGDB escritas, à
  espera das chaves. Pausa para organizar: plano em 11 etapas e esta nota.
- **16/12/2026.** Etapa 1 concluída: cópia própria para cada pessoa, só no computador, Steam na primeira
  versão e nome Créditos Finais, já aplicado no app.
- **16/12/2026.** Etapa 2 concluída: git, testes, cópia de segurança, acesso só local, tela de erro e ícone. O
  teste de instalação do zero encontrou e corrigiu uma falha que impediria outra pessoa de rodar o projeto.
