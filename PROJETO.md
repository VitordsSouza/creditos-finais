# Créditos Finais: nota do projeto

Este arquivo conta o que é o projeto, em que pé está, o que vem a seguir e por que cada decisão foi
tomada. É atualizado no fim de cada etapa. Para instalar e rodar, veja o [README](README.md).

Última atualização: 17/12/2026. Etapas 1 a 4, 4B e 4C concluídas. Etapa atual: **5, Adicionar e editar** (construída; falta o teste com buscas de jogos, que depende do IGDB). A **5B, Catálogo de filmes e séries**, está construída e espera o uso de verdade. A **6, Coleção**, também está construída e espera a sua aprovação.

**Próximos passos:**

1. Cadastrar 20 filmes e séries já terminados. Se algum vier com título ou ano errado, corrigir a busca. Isso fecha a 5B.
2. Pôr no `.env.local` a credencial do IGDB, para testar a busca de jogos e fechar a 5. A chave do OMDb, opcional, traz as capas dos filmes.
3. Usar e aprovar a [etapa 6, Coleção](#6-coleção-construída-à-espera-do-uso-de-verdade). Depois, desenhar a 7, Ficha do item.

O projeto está em https://github.com/VitordsSouza/creditos-finais, aberto ao público. Para usar ou continuar em outra máquina, veja
[Continuar em outro computador](#continuar-em-outro-computador).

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
| Tela inicial e busca na coleção | Funcionam | Testar com muitos itens e com capas reais |
| Páginas Filmes e séries e Jogos | Funcionam, com filtros por tipo, nota e lançamento. Testadas com 650 itens inventados | Uso de verdade e capas reais |
| Adicionar e editar | Funciona pelo teclado, em sequência, e a exclusão pode ser desfeita | Cadastrar 20 itens reais |
| Busca de filmes e séries | Funciona sem chave, com o catálogo do IMDb. Testada com 52 títulos reais | Capas de filmes, que pedem a chave do OMDb ou do TMDB |
| Busca de jogos (IGDB) | Pronta, só testada com respostas simuladas | Credencial e teste real |
| Ficha do item | Funciona | Revisão de conteúdo e desenho |
| Tier lists | Funcionam com mouse, botões e teclado | Renomear lista, conforto com muitos itens |
| Jogos 100% | Marcação manual, em destaque na página Jogos | Steam |
| Livros e HQs | Não começou | Tudo |

Pontos fracos conhecidos da base:

- **Itens preenchidos à mão não têm vínculo.** Para eles, só o título indica a repetição. Um mesmo filme com
  título em português e em inglês passa sem aviso.
- **A cópia de segurança é manual** e fica no mesmo computador. Se o disco falhar, as duas se perdem.
- **Falha ao criar uma tier list perde o nome digitado.** Se o app estiver fechado na hora, a tela de erro
  toma o lugar do formulário. O cadastro de itens não tem esse problema.
- **A página leva um terço de segundo para responder depois de aparecer.** Um clique dado nesse instante se perde. Fica para a etapa 10.
- **Uma capa apagada de propósito volta.** Em itens do catálogo, o app procura uma vez por dia as capas que faltam.
- **Alerta conhecido nas ferramentas.** O `npm audit` acusa 4 avisos moderados no `drizzle-kit`, usado só para
  criar migrações. O app em si não tem nenhum.
- **As capas só são renovadas ou apagadas com o app em uso.** Se ele ficar meses fechado, as vencidas continuam
  no disco até a próxima abertura, quando são apagadas.

## Como trabalhamos

Uma etapa por vez. Nenhuma começa antes de a anterior ser aprovada, e todas seguem os mesmos passos:

1. **Combinar.** O que entra, o que fica de fora e quais escolhas dependem de quem é dono do projeto.
2. **Desenhar.** Em telas, uma proposta visual para aprovar antes do código final.
3. **Construir.** Só o que foi combinado. Ideias novas vão para a lista do fim, não para a etapa.
4. **Conferir.** Com a lista abaixo e com os critérios da própria etapa.
5. **Aprovar.** Uso de verdade por quem é dono do projeto. Ajustes entram aqui.
6. **Registrar.** Esta nota é atualizada: situação, decisões e diário.

Preferências de quem é dono do projeto, que valem para qualquer tela nova:

- Reduzir o tamanho vale só para as letras. Capas, espaços e botões ficam em tamanho cheio.
- As telas novas seguem a tela inicial: capas grandes, letras contidas, cartões e fileiras que deslizam.
- Não voltam: os anos 70, as lombadas na estante e a escolha entre paletas.
- Os avisos e relatos são curtos e em português simples.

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
| 4B | Seção de jogos | Jogos em página própria, com os 100% em destaque |
| 4C | Visual moderno | Tela inicial nova e o app inteiro no visual moderno |
| 5 | Adicionar e editar | Cadastrar um item em segundos |
| 5B | Catálogo de filmes e séries | Buscar títulos sem depender de chave |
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
- `npm run conferir` roda tudo: tipos, lint, formatação, testes de regras e testes no navegador.
- `npm run copia` e `npm run restaurar`, testados com o app aberto e com o banco apagado.
- O servidor só aceita conexões deste computador.
- Instalação testada em uma pasta limpa, só com o README. Ela falhava sem o Visual Studio; corrigido.
- Tela de erro com caminho de volta e ícone próprio.

### 3. Modelo de dados (concluída em 16/12/2026)

**O que muda no banco.** Uma tabela e dois campos. Nada do que existe é apagado ou renomeado.

- `itens` ganha `criado_em` e `alterado_em`.
- `vinculos` é nova e diz de onde o item veio: fonte (`tmdb`, `igdb`, `steam`) e o código dele lá. Um jogo pode ter
  vínculo com o IGDB e com a Steam ao mesmo tempo. Item sem vínculo é o preenchido à mão.
- No TMDB o código leva o tipo junto (`movie/550`, `tv/550`), porque filmes e séries repetem números.

**Regras de item repetido.** Os itens de exemplo não contam.

- Mesmo vínculo: é o mesmo item. O app não deixa repetir e oferece abrir o que já existe.
- Mesmo tipo e mesmo título, sem diferenciar maiúsculas, acentos e pontuação: o app avisa e deixa adicionar
  mesmo assim. Se os dois têm ano e os anos são diferentes, não avisa.
- Corrigir o título mantém o vínculo. Trocar o tipo ou apagar o título inteiro desfaz.

**Capas.** Guardadas em `data/capas/`, fora do banco, como uma memória que o app refaz sozinho a partir do link.

- Os termos do TMDB proíbem guardar informações deles por mais de 6 meses. O app renova cada capa aos 5 meses
  e apaga aos 6 a que não conseguiu renovar; no lugar aparece a estampa até haver internet.
- Por isso as capas não entram na cópia de segurança. Depois de restaurar, elas são baixadas de novo.
- Medido: 70 KB por capa em média, ou uns 35 MB para 500 itens.
- Só entram imagens de até 5 MB (JPEG, PNG, WebP, AVIF ou GIF). O item é salvo sem esperar a capa.
- A capa é baixada na primeira vez em que aparece. Se não der, a tela tenta o link original e, por fim, mostra
  a estampa.

**Proteção.** Antes de mudar a estrutura de um banco com dados, o app faz uma cópia de segurança sozinho, em
`backups/antes-de-atualizar-….db`.

**Fica de fora.** A situação "quero ver" e os campos próprios de livros e HQs. Os dois podem entrar depois com
um campo novo, sem refazer nada.

Conferido: a atualização rodou em um banco vazio, em um com dados e na coleção real, que ficou idêntica; uma
cópia antiga foi restaurada na versão nova; o mesmo item não entra duas vezes sem aviso. Os vínculos foram
testados com buscas simuladas, porque as chaves ainda não existem. São 78 testes de regras e 22 no navegador.

### 4. Sistema visual (concluída em 16/12/2026)

O estilo dos anos 70 descrito aqui foi trocado na [etapa 4C](#4c-visual-moderno-concluída-em-16122026). Continuam valendo os
espaços, as alturas, os estados e os erros de preenchimento.

A direção já está escolhida: capas geométricas dos anos 70, paleta Preto e areia, capas grandes e letras
pequenas. Aqui ela virou regra. O arranjo das telas não mudou.

**O que foi encontrado.** 9 tamanhos de letra, 3 de canto e 15 de espaço. O botão principal não
reagia ao mouse. No modo escuro, divisórias e fundos de destaque quase sumiam (contraste de 1,21 e 1,08).

**Letras.** Seis tamanhos, em pixels. Caprasimo: 28 na faixa do topo, 22 em títulos e 18 em subtítulos. Libre Franklin: 16
no que se digita, 14 em textos e botões, 13 em detalhes, com pesos 400 e 600. Nada aumenta em relação a hoje, com uma
exceção: a nota sobre a capa na tier list passou de 12 para 13. Para não crescer, "Não classificados" usa Libre Franklin 14, e a
letra do tier nos botões e na ficha é Caprasimo 14. O título dentro das estampas segue proporcional à capa.

**Espaços.** 4, 8, 12, 16, 24, 32 e 48. Botões e campos têm 44 de altura. Com o espaço entre capas em 16, cada capa da coleção passou de 157 para
160 de largura.

**Cantos e molduras.** Canto de 2 em tudo. Moldura de 1 em campos e botões, de 2 em avisos, erros e no que está marcado,
dupla de 3 na janela, na ficha e no quadro.

**Cores.** As quatro da paleta ficam iguais, e cada uma tem uma função.

- Marrom: ação principal, marcas de seleção, régua da nota e capas de série. Nunca em texto, porque no escuro o contraste é de só 3,61.
- Areia: faixa do topo e capas de filme. Nunca sozinha como contorno no claro, onde quase não aparece.
- No escuro, a superfície foi de `#0d0c0b` para `#242322` e a linha, de `#1b1a19` para `#454341`.
- Erro não ganha vermelho: usa moldura forte e texto junto do campo. As cores do S ao F ficam só nas tier lists.

**Estados.** Todo componente tem normal, mouse em cima, apertado e foco pelo teclado; o que pode ser desligado mostra isso com traço pontilhado. Campo também tem erro;
capa também tem escolhida. O foco é sempre um contorno de 2 a uma distância de 2. Movimento só em resposta à pessoa, em 150 ms.

**Erros de preenchimento.** Cada um aparece embaixo do seu campo, que recebe o foco, e some quando a pessoa corrige. Os balões
padrão do navegador saíram.

**No código.** Cada componente fica em um lugar só (botão, campo, aviso, janela, capa, selo). Com `npm run dev`, o endereço
`/sistema` mostra todos eles, em todos os estados e nos dois modos; na versão final ele não existe. O teste
`testes/regras/medidas.test.ts` recusa letra, espaço, canto, moldura ou cor fora do sistema, e outro mede o contraste.

**Ficou de fora.** Mudar o arranjo das telas, criar telas novas ou trocar a paleta.

Conferido: as telas reais, medidas no navegador, só têm os seis tamanhos de letra. São 163 testes de regras e 29 no navegador.

### 4B. Seção de jogos (concluída em 16/12/2026)

Pedida em 16/12/2026: os jogos deixam de ficar misturados com filmes e séries e ganham uma página própria. Vem antes da etapa 5
porque o botão de adicionar passa a existir em duas páginas.

**Navegação.** Três links no topo, com o da página atual marcado: Filmes e séries, Jogos e Tier lists.

**Filmes e séries** (`/`). A página principal de hoje, sem os jogos. Filtros: Tudo, Filmes e Séries.

**Jogos** (`/jogos`). Dois grupos na mesma página: "Completados 100%" primeiro, "Outros jogos" depois. A ordem escolhida vale para
os dois. É aqui que os jogos da Steam vão entrar, na etapa 9.

**Tier lists** (`/tier-lists`). Página nova com todas as listas e o botão "Nova tier list". Filmes e séries e Jogos continuam
mostrando ao lado as listas que servem para eles, também com o botão de criar, que já sugere o que entra. Uma lista de
"Filmes, séries e jogos" (antes "Tudo da coleção") aparece nos dois lugares e pode misturar jogos com filmes e séries.

**Adicionar.** Em Jogos, "Adicionar jogo" abre direto em jogo, sem perguntar o tipo. Em Filmes e séries, só se escolhe entre os dois.
Por isso, ao editar, um filme ou série não vira mais jogo, nem o contrário: é preciso excluir e adicionar na página certa.

**Exemplos.** Entram e saem por página: remover os de jogos não mexe nos filmes.

**Dados.** Nada muda no banco. Itens, notas e listas continuam como estão, inclusive "Jogos que fiz 100%".

**Fica de fora.** A Steam (etapa 9), procurar dentro da coleção (etapa 6) e separar filmes de séries.

Pronta quando: nenhum jogo aparece em Filmes e séries, e dá para criar uma tier list a partir das três páginas.

Conferido: os dois critérios viraram testes, e as páginas cabem em janelas de 375, 700 e 1024. São 177 testes de regras e 35 no navegador.

### 4C. Visual moderno (concluída em 16/12/2026)

Pedida em 16/12/2026: uma tela no estilo do IMDb, com a mesma paleta. A proposta foi aprovada e passou a valer para o app inteiro,
antes da etapa 5, para não construir o formulário duas vezes.

**Topo.** Igual em todas as páginas: nome do app, busca na coleção, as três páginas, o modo claro ou escuro e "Adicionar".

- A busca ignora acentos e maiúsculas, anda com as setas e abre a ficha do item.
- "Adicionar" saiu das páginas e ficou só aqui. Em Jogos abre direto em jogo; em Filmes e séries oferece os dois; no início e nas
  tier lists, os três.

**Início** (`/`). Página nova. Filmes e séries passou para `/filmes-e-series`.

- Destaque com as 10 maiores notas, uma de cada vez. Ele não anda sozinho.
- Tier lists como cartões, com as três capas mais bem classificadas.
- Faixa para dar nota ao que ainda não tem, de 0 a 10. Dá para corrigir na hora, e os décimos ficam na ficha. Some quando não falta nenhuma.
- Coleção em uma fileira com filtros, com os 20 mais recentes de cada um.

**Endereços.** O filtro e a ficha aberta ficam no endereço da página. Recarregar não perde o lugar.

**Aparência.** O app abre no modo escuro, e o claro continua disponível.

- Letras: só Libre Franklin. 36 no destaque, 24 em títulos, 18 em subtítulos, 16, 14 e 13. Pesos 400, 600 e 700.
- Cantos: 6 em botões, campos e capas; 10 em cartões; redondo nos filtros.
- Cores: as quatro da paleta. A areia aparece nos títulos e na estrela do escuro, no nome do app e na faixa de nota. O marrom é a ação principal.
- Saíram a Caprasimo, o grão de papel, as molduras duplas e as faixas dos anos 70.

**Capas.** A capa real vem primeiro. Os 12 exemplos têm ilustrações próprias, em `public/exemplos/`. Para o resto, uma capa lisa com o
título e a cor do tipo.

**Ficou de fora.** Imagens largas de verdade no destaque: o TMDB tem, mas guardar o link pede um campo novo no banco. Por enquanto, a
capa real aparece ampliada e desfocada atrás. Essa parte ainda não foi vista com capas reais, porque faltam as chaves.

Conferido: telas vistas em 1440, 1024 e 390, nos dois modos, com títulos longos e sem ilustração. São 220 testes de regras e 42 no navegador.

### 5. Adicionar e editar (construída, falta o teste com buscas reais)

Vem antes da coleção porque é por aqui que entram os dados reais, usados para avaliar as outras telas.

**O que foi encontrado**, medindo o cadastro anterior com buscas simuladas:

- Digitar "8,5" na nota virou "85" no navegador de teste, que está em inglês. O campo depende do idioma do navegador.
- Rolar a página com o mouse sobre a nota em edição muda o valor sem querer (8 virou 7,9).
- Na régua, cada décimo ocupa 3,6 pixels: acertar um número exige mira. Sem nota, ela aparece no 0, como se fosse nota zero.
- A janela fecha a cada item e o foco se perde. Cadastrar 20 exige abrir 20 vezes.
- Fechar a janela, até com Esc, descarta o que foi escrito sem perguntar.
- Excluir pede confirmação, mas não tem volta.

**Nota.**

- O campo aceita vírgula e ponto em qualquer navegador, e a roda do mouse não mexe nele.
- A régua ganha os números de 0 a 10. Com o mouse, clicar ou arrastar anda de 0,5 em 0,5. Para os décimos, digitar ou usar as setas
  (0,1); Page Up e Page Down andam 1 inteiro.
- Sem nota, a régua fica sem marcador. Apagar o campo tira a nota.

**Escolher na busca.** A capa aparece ao lado do título, para confirmar que é a obra certa, e o foco vai direto para a nota. O
caminho todo cabe no teclado: escrever, escolher, dar a nota, Enter. O link da capa fica atrás de "Trocar capa".

**Adicionar vários.** "Adicionar e continuar" guarda o item, diz o que entrou e deixa a janela aberta no mesmo tipo, com o foco no
título. Ao fechar, o item novo fica escolhido na coleção. "Terminei em" ganha o botão "Hoje", e nunca se preenche sozinho.

**Excluir e desfazer.** Excluir passa a ser um clique, e um aviso oferece "Desfazer". Volta tudo: nota, comentário, capa, datas,
vínculo e lugar nas tier lists. O aviso não some sozinho: fica até ser fechado, até outra exclusão ou até sair da página. Depois disso, a
exclusão é definitiva.

**Fechar com algo escrito.** A janela pergunta antes de descartar. Sem mudanças, fecha direto.

**Busca com TMDB e IGDB de verdade.** Vinte títulos de teste: incompletos, em português, com acento, repetidos em anos diferentes e
jogos com nome traduzido. A ordem e os filtros dos resultados são ajustados pelo que aparecer. O aviso de item repetido (feito na
etapa 3) é conferido junto. Depende das chaves no `.env.local`; o resto pode ser construído antes.

**Fica de fora.** Importar listas de outros serviços, editar vários itens de uma vez, desfazer a exclusão de uma tier list e desfazer
"Remover exemplos".

Pronta quando: 20 itens reais foram cadastrados sem precisar corrigir nada à mão.

**O que a construção definiu:**

- Uma nota com mais de uma casa decimal, como 8,55, é recusada com explicação. Antes era arredondada em silêncio.
- A exclusão só pode ser desfeita enquanto a página está aberta: recarregar também a torna definitiva.
- Desfazer é recusado se o mesmo título da busca tiver sido adicionado de novo nesse meio-tempo.

Conferido com buscas simuladas: cada problema encontrado virou teste, e as telas foram vistas nos dois modos e em janela estreita. São
251 testes de regras e 51 no navegador. Falta a parte do TMDB e do IGDB de verdade, e com ela o critério acima.

### 5B. Catálogo de filmes e séries (construída, à espera do uso de verdade)

Pedida em 16/12/2026, porque a chave do TMDB demora a sair. A busca de filmes e séries passa a usar um catálogo no próprio computador, montado
com os arquivos abertos do IMDb. Os jogos continuam no IGDB.

**O que foi medido no desenho**, com o começo dos arquivos (até 40 MB de cada um, sem baixar tudo):

- Têm título brasileiro 95,7% das obras com mais de 10 mil votos, 75,6% das com mais de mil e 27,8% das com mais de 25.
- Em um protótipo com 151 mil obras, 23 de 26 buscas em português e inglês trouxeram a obra esperada em primeiro lugar, em cerca de 5 ms ou menos.
- As outras três: "podreoso chefao", errado de propósito, não achou nada; "o" e "it" são curtas demais para ter uma resposta certa na amostra.

**O que entra.** Filmes, filmes para TV, especiais, séries e minisséries com pelo menos 25 votos, sem conteúdo adulto. São 395 mil obras em
64 MB. Curtas, episódios e o que tiver menos votos ficam de fora e podem ser preenchidos à mão.

**Montar e atualizar.**

- Na primeira vez, a janela de adicionar explica e oferece "Baixar catálogo", dizendo o tamanho: 770 MB. O mesmo pode ser feito com `npm run catalogo`.
- Os arquivos são lidos enquanto chegam, sem ficar guardados. Nesta conexão levou 1 min 36 s. Se a internet cair, o download continua de onde parou.
- O app continua funcionando durante a montagem, com o andamento à vista. O catálogo novo só entra no lugar do antigo quando está completo.
- Nada se atualiza sozinho. O rodapé mostra a data do catálogo e o botão "Atualizar".
- Fica em `data/catalogo.db`, separado da coleção e fora das cópias de segurança, porque pode ser refeito.

**Buscar.**

- Ignora acentos, maiúsculas e pontuação, e aceita a última palavra pela metade.
- Procura no título brasileiro, no de Portugal, no original e no internacional. Mostra o brasileiro; se não houver, o internacional.
- Título igual ao digitado vem primeiro, depois os que começam igual. Entre eles, os mais votados. O artigo do começo não conta.
- "duna parte 2" acha "Duna: Parte Dois", e "duna 1984" escolhe pelo ano.
- Cada sugestão mostra título, ano e título original, com a capa desenhada pelo app. Pedir oito capas a cada letra gastaria o limite diário do OMDb.

**Capas.** Só a da obra escolhida é procurada, pelo código do IMDb. O foco vai para a nota sem esperar. Se o item for salvo antes, a capa entra depois.

| Ordem | Fonte | Chave | Serve para |
| --- | --- | --- | --- |
| 1 | TMDB | Opcional | Filmes e séries, com capa em português |
| 2 | TVmaze | Não precisa | Séries |
| 3 | OMDb | Gratuita, por e-mail | Filmes, e séries que o TVmaze não tiver |
| 4 | Nenhuma | | Capa desenhada pelo app, ou um link em "Trocar capa" |

Sem nenhuma chave, portanto, filmes ficam com a capa desenhada e séries têm capa real. As regras de guardar por até 6 meses valem para todas.

**TMDB.** Com o catálogo montado, ele só fornece capas. Sem o catálogo e com a chave, a busca funciona como hoje.

**Repetidos.** O item guarda o código do IMDb, então a mesma obra não entra duas vezes. Itens antigos, com código do TMDB ou sem código, continuam
sendo comparados por título e ano.

**Termos.** O IMDb permite o uso pessoal e não comercial, proíbe republicar os dados e pede o crédito por escrito. Por isso, cada pessoa baixa o seu catálogo, ele nunca vai junto
com o projeto, e o rodapé ganha os créditos do IMDb e do TVmaze.

**Fica de fora.** Corrigir erros de digitação na busca, sinopse, elenco, nota do IMDb e jogos.

Pronta quando: 20 filmes e séries de verdade foram cadastrados com título e ano certos, sem chave nenhuma e sem corrigir nada à mão.

Conferido com o catálogo completo: 52 buscas de filmes e séries reais, de 1957 a 2025, trouxeram a obra certa em primeiro lugar, com o ano certo, em
15 ms (mediana). A primeira rodada errou três, o que levou às regras do artigo e dos números. O TVmaze entregou as três capas de séries pedidas. São 281 testes
de regras e 56 no navegador, com um IMDb de mentira. Não conferido: as capas do OMDb e do TMDB, que dependem das chaves.

### 6. Coleção (construída, à espera do uso de verdade)

A busca pelo título e o filtro no endereço vieram na etapa 4C. Falta achar algo quando o título não vem à cabeça.

**O que foi medido antes de construir**, com 500 filmes e séries e 150 jogos inventados, sem imagens de capa, em um banco de teste:

- A velocidade não é problema. A página responde em 0,4 segundo, filtrar e abrir a ficha levam menos de 20 ms, e ordenar, uns 90 ms.
- Filmes e séries tem 42 telas de altura, e só dá para reduzir por tipo.
- O filtro e a ordem somem ao rolar. Para trocar, é preciso voltar ao começo.
- A ordem se perde ao recarregar a página.
- Em Jogos, "Outros jogos" só aparece depois de todos os completados 100%.
- A data em "Terminei em" não serve para ordenar.

**Filtros que se combinam.** Tipo, nota e lançamento, nas duas páginas.

- Nota: 9 ou mais, de 7 a 8,9, abaixo de 7 e sem nota.
- Lançamento: por década, só com as que existem na coleção.
- Em Jogos, os botões são Tudo, 100% e Outros. Em Tudo, os dois grupos continuam como hoje.
- Os números dos botões acompanham os outros filtros. Uma linha diz quantos itens sobraram e oferece "Limpar filtros".
- Ficam no endereço, como o tipo já fica.

**Ordem.** Entram "Terminados por último" e "Lançamento mais novo", com os itens sem data no fim. A escolha fica guardada neste computador, uma para
cada página, e vale até ser trocada.

**Barra à vista.** Filtros e ordem ficam presos abaixo do topo ao rolar. Em janela estreita, rolam com a página.

**Nada encontrado.** A tela diz quais filtros estão ligados e oferece "Limpar filtros".

**Primeiro uso.** Com a página vazia, saem os filtros e a ordem. No lugar, três capas ilustradas, "Adicionar" e "Ver com exemplos". Em
Filmes e séries, também a oferta de baixar o catálogo, se ele ainda não existir.

**Fica de fora.** Dividir em páginas ou carregar aos poucos, porque a medição mostrou que não precisa; capas menores; filtros por gênero, que o banco não
tem; filtros guardados com nome.

O banco não muda.

Pronta quando: qualquer item é achado em poucos segundos em uma coleção de 500.

**O que a construção definiu:**

- O título da página e o total continuam no primeiro uso. As tier lists só aparecem ali se já houver alguma.
- A tela inicial vazia ganhou o mesmo desenho, com um exemplo de cada tipo.
- Depois de adicionar, os filtros de nota e de lançamento saem, para o item novo não ficar escondido. O de tipo só sai se for de outro tipo.
- Um filtro que não existe no endereço é ignorado.
- A ordem fica em um cookie, para a página já chegar na ordem certa. Ela não vai junto na cópia de segurança.

Conferido com 650 itens inventados: filtrar leva uns 15 ms e ordenar, uns 30 ms. As telas foram vistas em 1440, 1024 e 390, em parte delas no modo claro. São 288 testes de
regras e 65 no navegador. Neste computador, um dos 65 falha só porque o navegador de teste é antigo e escreve a moldura do foco em outra ordem. Não conferido: muitos itens
com capas reais.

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
- Termos de uso do IGDB e da Steam conferidos na fonte, e os do TMDB relidos. Falta saber se título e ano
  confirmados pela pessoa também entram no limite de 6 meses do TMDB.
- Aviso do TMDB no rodapé com o texto exato que os termos pedem.
- Primeiro uso guiado: o app funciona sem nenhuma chave e explica como ligar cada busca.
- Como atualizar para uma versão nova sem perder a coleção.
- README testado por alguém que nunca viu o projeto.

Pronta quando: outra pessoa instala, usa e atualiza a própria cópia sem ajuda.

### 11. Livros e HQs

- Escolher de onde vêm os dados, com atenção à cobertura em português.
- Cor de capa própria para cada tipo, seguindo o sistema visual.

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
| 16/12/2026 | Sem a situação "quero ver" na primeira versão | O app é para o que já terminou. Pode entrar depois com um campo novo |
| 16/12/2026 | Rever ou rejogar não cria outro registro | Um item, uma nota, que pode mudar |
| 16/12/2026 | Capas guardadas fora do banco e das cópias, por até 6 meses | É o limite dos termos do TMDB. A mesma regra vale para o IGDB |
| 16/12/2026 | Ao editar, título igual ao de outro item não gera aviso | A pessoa já decidiu ao adicionar; repetir a pergunta atrapalharia |
| 16/12/2026 | Erros sem vermelho: moldura forte e texto junto do campo | A paleta fica com as quatro cores |
| 16/12/2026 | Medida nova só entra pelo sistema visual | Um teste recusa o que estiver fora, para as telas não se afastarem de novo |
| 16/12/2026 | Jogos em uma página própria, separados de filmes e séries | Pedido de quem é dono do projeto. As tier lists continuam podendo misturar tudo |
| 16/12/2026 | Visual moderno, no estilo do IMDb, no lugar dos anos 70 | Pedido de quem é dono do projeto. A paleta é a mesma |
| 16/12/2026 | O app abre no modo escuro | É o da proposta aprovada. Quem já escolheu um modo continua com ele |
| 16/12/2026 | Excluir um item não pede confirmação | Com "Desfazer", a confirmação só atrasa. Excluir uma tier list continua como estava |
| 16/12/2026 | Catálogo próprio de filmes e séries, com os arquivos abertos do IMDb | A chave do TMDB demora a sair. Funciona sem chave, sem internet e para cada pessoa que instalar |
| 16/12/2026 | Só entram no catálogo obras com 25 votos ou mais | Com 100, cairia quase à metade, mas sumiriam obras menos conhecidas, inclusive brasileiras |
| 17/12/2026 | Repositório público no GitHub, com e-mail anônimo no histórico | Facilita compartilhar e usar em mais de um computador |
| 17/12/2026 | Coleção em uma página só, sem carregar aos poucos | Com 500 itens ela responde em 0,4 segundo. Os filtros resolvem o tamanho |
| 16/12/2026 | Nome: Créditos Finais | O que aparece quando um filme, série ou jogo termina |

## Decisões em aberto

Nenhuma no momento.

## Mapa do código

Next.js 16, React 19, TypeScript, Tailwind 4, SQLite com Drizzle e dnd-kit para arrastar.

| Onde | O que tem |
| --- | --- |
| `src/app/` | Páginas, estilos globais, ações que gravam no banco (`acoes.ts`) e as rotas de busca e de capas (`api/`) |
| `src/components/` | Telas (topo, início, coleção, ficha, formulário, quadro) e as peças do sistema visual (`botao`, `campo`, `aviso`, `janela`, `capa`, `selo`) |
| `src/app/globals.css` | As cores e medidas do sistema visual |
| `src/lib/` | Regras (`dominio.ts`, `nota.ts`, `quadro.ts`, `repetidos.ts`), filtros e ordem da coleção (`filtros.ts`), buscas (`catalogo.ts`, `igdb.ts`, `tmdb.ts`) e capas (`capa-da-obra.ts`, `capas.ts`) |
| `public/exemplos/` | Ilustrações dos itens de exemplo. O nome do arquivo sai do título (`ilustracoes.ts`) |
| `src/db/` | Estrutura do banco (`schema.ts`) e leituras (`consultas.ts`) |
| `drizzle/` | Migrações, aplicadas sozinhas quando o app abre |
| `data/` | O banco de dados, o catálogo (`catalogo.db`) e as capas baixadas (`capas/`). Pessoal, nunca compartilhar |
| `backups/` | Cópias de segurança do banco. Pessoais também |
| `scripts/` | Cópia e restauração do banco, e montagem do catálogo |
| `testes/` | `regras/`, rápidos e sem navegador, e `navegador/`, com o app de verdade |

Os nomes no código estão em português. Antes de mexer no Next.js, leia o `AGENTS.md`: esta versão mudou
bastante.

## Continuar em outro computador

O código vem do GitHub. Precisa do [Git](https://git-scm.com) e do Node.js 24.15 ou mais novo:

```
git clone https://github.com/VitordsSouza/creditos-finais.git
cd creditos-finais
npm install
npm run build
npm start
```

O que **não** vem junto, porque é pessoal ou pode ser refeito:

| O quê | Como levar |
| --- | --- |
| A coleção | No computador antigo, `npm run copia`. Leve o arquivo novo de `backups/` para a pasta `backups/` do outro e rode `npm run restaurar nome-do-arquivo.db` |
| As chaves | Recrie o `.env.local`, como no README. Nunca mande esse arquivo pelo GitHub |
| O catálogo | `npm run catalogo`, ou o botão "Baixar catálogo" |
| As capas | Nada a fazer: são baixadas de novo |

As coleções **não se sincronizam**: cada computador tem a sua, e restaurar uma cópia substitui a que estiver lá. Escolha um dos dois para cadastrar.

Para o código não se desencontrar, comece com `git pull` e termine com `git push`. Antes do primeiro registro no computador novo, configure o
nome e o e-mail anônimo do GitHub (em Settings, Emails), porque o histórico é público:

```
git config user.name "Seu Nome"
git config user.email "seu-endereco@users.noreply.github.com"
```

## Antes de compartilhar

O jeito mais simples é mandar o link do GitHub. Não compacte a pasta inteira: iriam junto as suas chaves (`.env.local`), a sua coleção
(`data/`) e as cópias dela (`backups/`). Este comando cria um zip só com o projeto, no estado do último registro no git:

```
git archive -o creditos-finais.zip HEAD
```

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
- **16/12/2026.** Etapa 3 concluída: origem e datas dos itens, aviso de repetido, capas guardadas no computador e
  cópia automática antes de atualizar o banco. Os testes acharam um erro antigo, já corrigido: uma capa que
  falhava cedo demais deixava uma imagem quebrada no lugar da estampa.
- **16/12/2026.** Etapa 4 concluída: medidas e cores com regra, componentes únicos, página interna `/sistema` e erros junto
  de cada campo. Os testes acharam um defeito no foco do teclado, que começava quase invisível e levava um instante para
  aparecer; já corrigido.
- **16/12/2026.** Seção de jogos (4B) concluída: Filmes e séries, Jogos e Tier lists viraram três páginas, com os links no topo.
  O banco não mudou.
- **16/12/2026.** Visual moderno (4C) concluído: topo com busca e "Adicionar", tela inicial nova e todas as páginas no estilo aprovado. O
  banco não mudou. Testar com títulos sem ilustração mostrou o selo de 100% por cima do título, já corrigido.
- **16/12/2026.** Etapa 5 construída: nota com vírgula ou ponto, régua com números, capa à vista ao escolher, cadastro em sequência,
  "Desfazer" ao excluir e pergunta antes de descartar. O banco não mudou. O teste com 20 títulos reais espera as chaves do TMDB e do IGDB.
- **16/12/2026.** Desenho da etapa 5B: catálogo próprio de filmes e séries, com os arquivos abertos do IMDb, para não depender da chave do TMDB. Testado em amostra e
  à espera de aprovação.
- **16/12/2026.** Etapa 5B construída: catálogo de filmes e séries no próprio computador, busca sem chave e capa procurada depois da escolha. O banco da
  coleção não mudou. O primeiro download caiu, provavelmente porque o
  computador entrou em espera naquele momento; agora ele tenta continuar de onde parou.
- **17/12/2026.** Projeto publicado no GitHub. A nota ganhou os próximos passos, as preferências de tela e o guia para continuar em outro computador.
- **17/12/2026.** Desenho da etapa 6: filtros que se combinam, ordem guardada, barra à vista e primeiro uso. Medido com 650 itens inventados e à espera de
  aprovação.
- **17/12/2026.** Etapa 6 construída: filtros que se combinam, ordem guardada, barra à vista, aviso de nada encontrado e primeiro uso. O banco não mudou.
  Os testes acharam o leque de capas passando da janela em 1024, já corrigido.
