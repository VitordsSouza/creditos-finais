import { afterEach, beforeEach, expect, test, vi } from "vitest";
import {
  adicionarExemplos,
  criarLista,
  darNota,
  guardarCapa,
  desfazerExclusao,
  editarLista,
  excluirItem,
  excluirLista,
  removerExemplos,
  salvarItem,
  salvarPosicoes,
} from "@/app/acoes";
import { buscarItens, buscarLista, buscarListas } from "@/db/consultas";
import { getDb } from "@/db";
import { itens, posicoes, vinculos } from "@/db/schema";
import { CATEGORIAS_INICIAIS } from "@/lib/dominio";
import { EXEMPLOS } from "@/lib/exemplos";
import { ERRO_DA_NOTA } from "@/lib/nota";

vi.mock("next/cache", () => ({ refresh: () => {} }));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`foi para ${url}`);
  },
}));

const SALVO = { id: expect.any(Number) };
const VAZIAS = { S: [], A: [], B: [], C: [], D: [], E: [], F: [] };

function dados(campos: Record<string, string>) {
  const d = new FormData();
  for (const [campo, valor] of Object.entries(campos)) d.set(campo, valor);
  return d;
}

const novo = (campos: Record<string, string> = {}) =>
  salvarItem(null, dados({ tipo: "jogo", titulo: "Celeste", ...campos }));

const FILME_550 = { tipo: "filme", titulo: "Clube da Luta", fonte: "tmdb", codigo: "movie/550" };
const DOIS_MINUTOS = 2 * 60 * 1000;

afterEach(() => {
  vi.useRealTimers();
});

beforeEach(() => {
  delete (globalThis as { __banco?: unknown }).__banco;
});

test("salva todos os campos, limpando espaços e aceitando vírgula na nota", async () => {
  expect(
    await novo({
      titulo: "  Celeste ",
      ano: "2018",
      nota: "9,3",
      capaUrl: "https://exemplo.com/a.jpg",
      concluidoEm: "2024-03-01",
      comentario: "Difícil e justo",
      completou100: "on",
    }),
  ).toEqual({ id: 1 });
  expect(await buscarItens()).toEqual([
    {
      id: 1,
      tipo: "jogo",
      titulo: "Celeste",
      ano: 2018,
      nota: 9.3,
      capaUrl: "https://exemplo.com/a.jpg",
      concluidoEm: "2024-03-01",
      comentario: "Difícil e justo",
      completou100: true,
      exemplo: false,
      criadoEm: expect.any(Date),
      alteradoEm: expect.any(Date),
      vinculos: [],
    },
  ]);
});

test("só tipo e título são obrigatórios, e nota em branco fica sem nota", async () => {
  await novo({ nota: "" });
  expect((await buscarItens())[0]).toMatchObject({ nota: null, ano: null, capaUrl: null });
});

test("nota zero é guardada como zero", async () => {
  await novo({ nota: "0" });
  expect((await buscarItens())[0].nota).toBe(0);
});

test.each([
  [{ tipo: "livro" }, "Escolha se é filme, série ou jogo.", undefined],
  [{ titulo: "   " }, "Escreva o título.", "titulo"],
  [{ ano: "98" }, "O ano precisa ter 4 dígitos.", "ano"],
  [{ nota: "10,1" }, ERRO_DA_NOTA, "nota"],
  [{ nota: "9,25" }, ERRO_DA_NOTA, "nota"],
  [{ nota: "-1" }, ERRO_DA_NOTA, "nota"],
  [{ nota: "ótimo" }, ERRO_DA_NOTA, "nota"],
  [
    { capaUrl: "javascript:alert(1)" },
    "O link da capa precisa começar com http:// ou https://.",
    "capaUrl",
  ],
  [{ concluidoEm: "01/03/2024" }, "Data inválida.", "concluidoEm"],
])("recusa %j e não grava nada", async (campos, erro, campo) => {
  expect(await novo(campos)).toEqual({ erro, campo });
  expect(await buscarItens()).toEqual([]);
});

test("100% só vale para jogo, mesmo mudando o tipo depois", async () => {
  await novo({ completou100: "on" });
  await salvarItem(1, dados({ tipo: "filme", titulo: "Celeste", completou100: "on" }));
  expect((await buscarItens())[0]).toMatchObject({ tipo: "filme", completou100: false });
});

test("dar nota muda só a nota, e o exemplo passa a ser da pessoa", async () => {
  await adicionarExemplos();
  const antes = await buscarItens();
  expect(antes).toHaveLength(EXEMPLOS.length);
  const elden = antes.find((i) => i.nota === null)!;

  expect(await darNota(elden.id, 8.5)).toEqual({});
  const depois = await buscarItens();
  expect(depois).toEqual(
    antes.map((i) =>
      i.id === elden.id ? { ...i, nota: 8.5, exemplo: false, alteradoEm: expect.any(Date) } : i,
    ),
  );
});

test.each([-1, 10.1, 11, 8.55, NaN, "9" as unknown as number])(
  "dar nota recusa %j",
  async (nota) => {
    await novo();
    expect(await darNota(1, nota)).toEqual({ erro: ERRO_DA_NOTA });
    expect((await buscarItens())[0].nota).toBeNull();
  },
);

test("dar nota a um item já excluído avisa", async () => {
  expect(await darNota(1, 9)).toEqual({
    erro: "Este item não existe mais. Ele pode ter sido excluído.",
  });
});

test("editar muda só aquele item", async () => {
  await novo();
  await novo({ titulo: "Hades" });
  await salvarItem(1, dados({ tipo: "jogo", titulo: "Celeste", nota: "10" }));
  expect((await buscarItens()).map((i) => [i.titulo, i.nota])).toEqual([
    ["Hades", null],
    ["Celeste", 10],
  ]);
});

test("remover exemplos não leva os itens da pessoa, nem um exemplo que ela editou", async () => {
  await adicionarExemplos("filmesESeries");
  await adicionarExemplos("jogos");
  expect(await buscarItens()).toHaveLength(EXEMPLOS.length);
  await novo({ titulo: "Meu jogo" });
  await salvarItem(1, dados({ tipo: "serie", titulo: "Dark, editado" }));
  await removerExemplos("jogos");
  await removerExemplos("filmesESeries");
  expect((await buscarItens()).map((i) => i.titulo)).toEqual(["Meu jogo", "Dark, editado"]);
});

test("os exemplos de uma página não mexem nos da outra", async () => {
  await adicionarExemplos("jogos");
  const jogos = await buscarItens();
  expect(new Set(jogos.map((i) => i.tipo))).toEqual(new Set(["jogo"]));
  await adicionarExemplos("filmesESeries");
  await removerExemplos("filmesESeries");
  expect(await buscarItens()).toEqual(jogos);
});

test("a lista guarda a ordem, e classificar nunca muda a nota", async () => {
  await novo({ nota: "7" });
  await novo({ titulo: "Hades", nota: "9" });
  await expect(criarLista(dados({ nome: "Jogos", filtro: "jogo" }))).rejects.toThrow(
    "foi para /tier-lists/1",
  );

  await salvarPosicoes(1, { ...VAZIAS, S: [1, 2] });
  await salvarPosicoes(1, { ...VAZIAS, S: [2, 1] });

  const lista = await buscarLista(1);
  expect(lista?.posicoes.S).toEqual([2, 1]);
  expect(lista?.itens.map((i) => i.nota)).toEqual([9, 7]);
});

test("cada lista tem a sua classificação", async () => {
  await novo();
  for (const nome of ["Uma", "Outra"]) {
    await expect(criarLista(dados({ nome, filtro: "tudo" }))).rejects.toThrow();
  }
  await salvarPosicoes(1, { ...VAZIAS, S: [1] });
  await salvarPosicoes(2, { ...VAZIAS, F: [1] });
  expect((await buscarLista(1))?.posicoes).toMatchObject({ S: [1], F: [] });
  expect((await buscarLista(2))?.posicoes).toMatchObject({ S: [], F: [1] });
});

test("quem deixa de passar no filtro some da lista, e volta para a mesma faixa", async () => {
  await novo({ completou100: "on" });
  await expect(criarLista(dados({ nome: "100%", filtro: "jogo100" }))).rejects.toThrow();
  await salvarPosicoes(1, { ...VAZIAS, A: [1] });

  await salvarItem(1, dados({ tipo: "jogo", titulo: "Celeste" }));
  expect(await buscarLista(1)).toMatchObject({ itens: [], posicoes: VAZIAS });
  expect((await buscarListas())[0].total).toBe(0);

  await salvarItem(1, dados({ tipo: "jogo", titulo: "Celeste", completou100: "on" }));
  expect((await buscarLista(1))?.posicoes.A).toEqual([1]);
});

test("mexer na lista enquanto um item está fora não apaga o lugar dele", async () => {
  await novo({ completou100: "on" });
  await novo({ titulo: "Hades", completou100: "on" });
  await expect(criarLista(dados({ nome: "100%", filtro: "jogo100" }))).rejects.toThrow();
  await salvarPosicoes(1, { ...VAZIAS, A: [1], B: [2] });

  await salvarItem(1, dados({ tipo: "jogo", titulo: "Celeste" }));
  await salvarPosicoes(1, { ...VAZIAS, S: [2] });
  await salvarItem(1, dados({ tipo: "jogo", titulo: "Celeste", completou100: "on" }));
  expect((await buscarLista(1))?.posicoes).toMatchObject({ S: [2], A: [1], B: [] });
});

test("editar a lista muda nome e o que entra, e as posições voltam com o filtro", async () => {
  await novo();
  await novo({ tipo: "filme", titulo: "Duna" });
  await expect(criarLista(dados({ nome: "Tudo", filtro: "tudo" }))).rejects.toThrow();
  await salvarPosicoes(1, { ...VAZIAS, S: [2], C: [1] });

  expect(
    await editarLista(1, dados({ nome: "  Jogos ", filtro: "jogo" }), CATEGORIAS_INICIAIS),
  ).toEqual({});
  expect(await buscarLista(1)).toMatchObject({
    lista: { nome: "Jogos", filtro: "jogo" },
    posicoes: { S: [], C: [1] },
  });
  await editarLista(1, dados({ nome: "Tudo de novo", filtro: "tudo" }), CATEGORIAS_INICIAIS);
  expect((await buscarLista(1))?.posicoes).toMatchObject({ S: [2], C: [1] });

  expect(
    await editarLista(1, dados({ nome: " ", filtro: "tudo" }), CATEGORIAS_INICIAIS),
  ).toMatchObject({
    campo: "nome",
  });
  expect(
    await editarLista(1, dados({ nome: "X", filtro: "livro" }), CATEGORIAS_INICIAIS),
  ).toMatchObject({
    erro: "Escolha o que entra na lista.",
  });
  expect(
    await editarLista(9, dados({ nome: "X", filtro: "tudo" }), CATEGORIAS_INICIAIS),
  ).toMatchObject({
    erro: expect.stringContaining("não existe mais"),
  });
});

test("mudar o nome e a ordem das categorias não tira ninguém do lugar; remover, sim", async () => {
  for (const titulo of ["Celeste", "Hades", "Doom"]) await novo({ titulo });
  const campos = dados({ nome: "Jogos", filtro: "jogo" });
  for (let i = 0; i < 2; i++) await expect(criarLista(campos)).rejects.toThrow();
  for (const lista of [1, 2]) await salvarPosicoes(lista, { ...VAZIAS, S: [1], A: [2], B: [3] });

  const novas = [
    { codigo: "A", nome: "  Muito bom " },
    { codigo: "S", nome: "O melhor" },
    { nome: "Nunca mais" },
    // Um código repetido ou inventado não pode juntar duas categorias.
    { codigo: "S", nome: "Cópia" },
  ];
  expect(await editarLista(1, campos, novas)).toEqual({});
  const { lista, posicoes: lugares } = (await buscarLista(1))!;
  expect(lista.categorias.map((c) => c.nome)).toEqual([
    "Muito bom",
    "O melhor",
    "Nunca mais",
    "Cópia",
  ]);
  const codigos = lista.categorias.map((c) => c.codigo);
  expect(codigos.slice(0, 2)).toEqual(["A", "S"]);
  expect(new Set(codigos).size).toBe(4);
  expect(Object.values(lugares)).toEqual([[2], [1], [], []]);
  expect((await buscarListas()).find((l) => l.id === 1)?.porTier).toMatchObject({
    A: [{ id: 2 }],
    S: [{ id: 1 }],
  });
  // Só a lista editada muda.
  expect((await buscarLista(2))?.posicoes).toMatchObject({ S: [1], A: [2], B: [3] });

  // Uma tela aberta antes da mudança é recusada, e nada se perde.
  await expect(salvarPosicoes(1, { ...VAZIAS, S: [3] })).rejects.toThrow("mudaram");
  expect(Object.values((await buscarLista(1))!.posicoes)).toEqual([[2], [1], [], []]);
});

test("as categorias vão de 2 a 10, cada uma com um nome de até 40 letras", async () => {
  const campos = dados({ nome: "Jogos", filtro: "jogo" });
  await expect(criarLista(campos)).rejects.toThrow();
  const com = (...nomes: string[]) =>
    editarLista(
      1,
      campos,
      nomes.map((nome) => ({ nome })),
    );
  const quantidade = { erro: "Use de 2 a 10 categorias." };
  expect(await com("Só uma")).toEqual(quantidade);
  expect(await com(..."abcdefghijk")).toEqual(quantidade);
  expect(await com("Bom", " ")).toEqual({ erro: expect.stringContaining("precisa de um nome") });
  expect(await com("Bom", "x".repeat(41))).toEqual({ erro: expect.stringContaining("até 40") });
  expect((await buscarLista(1))?.lista.categorias).toEqual(CATEGORIAS_INICIAIS);
  expect(await com("Bom", "x".repeat(40))).toEqual({});
  expect(await com(..."abcdefghij")).toEqual({});
});

test("excluir um item tira das listas; excluir a lista mantém os itens", async () => {
  await novo();
  await novo({ titulo: "Hades" });
  await expect(criarLista(dados({ nome: "Jogos", filtro: "jogo" }))).rejects.toThrow();
  await salvarPosicoes(1, { ...VAZIAS, S: [1, 2] });

  await excluirItem(1);
  expect((await buscarLista(1))?.posicoes.S).toEqual([2]);
  // Direto no banco: a leitura da lista esconderia um registro órfão.
  expect(getDb().select().from(posicoes).all()).toHaveLength(1);

  await expect(excluirLista(1)).rejects.toThrow("foi para /");
  expect(await buscarLista(1)).toBeNull();
  expect(getDb().select().from(posicoes).all()).toEqual([]);
  expect((await buscarItens()).map((i) => i.titulo)).toEqual(["Hades"]);
});

test("lista precisa de nome e de um filtro conhecido", async () => {
  expect(await criarLista(dados({ nome: " ", filtro: "tudo" }))).toEqual({
    erro: "Dê um nome para a lista.",
    campo: "nome",
  });
  expect(await criarLista(dados({ nome: "X", filtro: "livros" }))).toEqual({
    erro: "Escolha o que entra na lista.",
  });
});

test("guarda quando entrou e quando mudou, e classificar não conta como mudança", async () => {
  vi.useFakeTimers({ now: new Date("2026-12-16T12:00:00Z") });
  await novo();
  const [antes] = await buscarItens();
  expect(antes.criadoEm).toEqual(new Date("2026-12-16T12:00:00Z"));
  expect(antes.alteradoEm).toEqual(antes.criadoEm);

  vi.advanceTimersByTime(DOIS_MINUTOS);
  await expect(criarLista(dados({ nome: "Jogos", filtro: "jogo" }))).rejects.toThrow();
  await salvarPosicoes(1, { ...VAZIAS, S: [1] });
  expect((await buscarItens())[0].alteradoEm).toEqual(antes.alteradoEm);

  await salvarItem(1, dados({ tipo: "jogo", titulo: "Celeste", nota: "9" }));
  const [depois] = await buscarItens();
  expect(depois.criadoEm).toEqual(antes.criadoEm);
  expect(depois.alteradoEm).toEqual(new Date("2026-12-16T12:02:00Z"));
});

test("o mesmo filme do TMDB não entra duas vezes, nem insistindo", async () => {
  expect(await novo(FILME_550)).toEqual(SALVO);
  expect((await buscarItens())[0].vinculos).toEqual([{ fonte: "tmdb", codigo: "movie/550" }]);

  const outroTitulo = dados({ ...FILME_550, titulo: "Fight Club" });
  const recusa = { erro: "Clube da Luta já está na sua coleção." };
  expect(await salvarItem(null, outroTitulo)).toEqual(recusa);
  expect(await salvarItem(null, outroTitulo, { mesmoAssim: true })).toEqual(recusa);
  expect(await buscarItens()).toHaveLength(1);
});

test("um filme do TMDB guarda também o código do IMDb, e o mesmo filme do catálogo é repetido", async () => {
  vi.stubEnv("TMDB_TOKEN", "a.b.c");
  const rede = vi.fn<typeof fetch>();
  vi.stubGlobal("fetch", rede);
  rede.mockResolvedValueOnce(
    Response.json({ title: "Clube da Luta", runtime: 139, external_ids: { imdb_id: "tt0137523" } }),
  );
  expect(await novo(FILME_550)).toEqual(SALVO);
  const ligados = [
    { fonte: "tmdb", codigo: "movie/550" },
    { fonte: "imdb", codigo: "filme/tt0137523" },
  ];
  expect((await buscarItens())[0].vinculos).toEqual(expect.arrayContaining(ligados));

  const doCatalogo = {
    tipo: "filme",
    titulo: "Fight Club",
    fonte: "imdb",
    codigo: "filme/tt0137523",
  };
  expect(await novo(doCatalogo)).toEqual({ erro: "Clube da Luta já está na sua coleção." });

  // Editar não pergunta de novo nem perde o vínculo que veio junto.
  expect(await salvarItem(1, dados({ ...FILME_550, nota: "9" }))).toEqual(SALVO);
  expect((await buscarItens())[0].vinculos).toHaveLength(2);
  expect(rede).toHaveBeenCalledTimes(1);

  // Com o TMDB fora do ar, o item entra só com o vínculo dele.
  rede.mockRejectedValueOnce(new TypeError("sem internet"));
  expect(
    await novo({ tipo: "filme", titulo: "Duna", fonte: "tmdb", codigo: "movie/438631" }),
  ).toEqual(SALVO);
  expect((await buscarItens()).find((i) => i.titulo === "Duna")?.vinculos).toHaveLength(1);
});

test("só o título igual pede confirmação", async () => {
  await novo();
  expect(await novo({ titulo: "CELESTE!" })).toEqual({ erro: "Celeste já está na sua coleção." });
  const insistir = dados({ tipo: "jogo", titulo: "CELESTE!" });
  expect(await salvarItem(null, insistir, { mesmoAssim: true })).toEqual(SALVO);
  expect(await buscarItens()).toHaveLength(2);
  // Depois de aceito, editar não volta a reclamar.
  expect(await salvarItem(2, dados({ tipo: "jogo", titulo: "Celeste", nota: "8" }))).toEqual(SALVO);
});

test("editar mantém o vínculo, trocar o tipo desfaz, e a vaga fica livre", async () => {
  await novo(FILME_550);
  await salvarItem(1, dados({ ...FILME_550, titulo: "Clube da Luta (1999)", nota: "9" }));
  expect((await buscarItens())[0].vinculos).toHaveLength(1);

  await salvarItem(1, dados({ ...FILME_550, tipo: "serie" }));
  expect((await buscarItens())[0].vinculos).toEqual([]);
  expect(await novo(FILME_550)).toEqual(SALVO);
});

test("um item não pode ser ligado a um filme que já é de outro", async () => {
  await novo(FILME_550);
  await novo({ tipo: "filme", titulo: "Outro" });
  expect(await salvarItem(2, dados({ ...FILME_550, titulo: "Outro" }))).toEqual({
    erro: "Clube da Luta já está na sua coleção.",
  });
});

test("editar um jogo não mexe no vínculo da Steam", async () => {
  await novo({ fonte: "igdb", codigo: "7" });
  getDb().insert(vinculos).values({ itemId: 1, fonte: "steam", codigo: "504230" }).run();
  await salvarItem(1, dados({ tipo: "jogo", titulo: "Celeste" }));
  expect((await buscarItens())[0].vinculos).toEqual([{ fonte: "steam", codigo: "504230" }]);
  await salvarItem(1, dados({ tipo: "filme", titulo: "Celeste" }));
  expect((await buscarItens())[0].vinculos).toEqual([]);
});

test.each([
  { fonte: "tmdb", codigo: "tv/550" },
  { fonte: "imdb", codigo: "serie/tt0137523" },
  { fonte: "imdb", codigo: "tt0137523" },
  { fonte: "igdb", codigo: "550" },
  { fonte: "steam", codigo: "550" },
  { fonte: "tmdb", codigo: "movie/550/../1" },
])("ignora um vínculo que não serve para filme: %j", async (vinculo) => {
  await novo({ ...FILME_550, ...vinculo });
  expect((await buscarItens())[0].vinculos).toEqual([]);
});

test("excluir um item leva os vínculos, e ele pode voltar", async () => {
  await novo(FILME_550);
  await excluirItem(1);
  expect(getDb().select().from(vinculos).all()).toEqual([]);
  expect(await novo(FILME_550)).toEqual(SALVO);
});

test("desfazer a exclusão traz tudo de volta, no mesmo lugar", async () => {
  await novo({ titulo: "Hades", nota: "9", completou100: "on" });
  await novo({
    ...FILME_550,
    nota: "8,5",
    ano: "1999",
    capaUrl: "https://exemplo.com/a.jpg",
    concluidoEm: "2024-03-01",
    comentario: "Rever",
  });
  for (const nome of ["Uma", "Outra"]) {
    await expect(criarLista(dados({ nome, filtro: "tudo" }))).rejects.toThrow();
  }
  await salvarPosicoes(1, { ...VAZIAS, S: [2, 1] });
  await salvarPosicoes(2, { ...VAZIAS, F: [2] });
  const tudo = async () => [await buscarItens(), await buscarLista(1), await buscarLista(2)];
  const antes = await tudo();

  const excluido = (await excluirItem(2))!;
  expect(await buscarItens()).toHaveLength(1);
  expect(await desfazerExclusao(excluido)).toEqual({});
  expect(await tudo()).toEqual(antes);
  // Um segundo clique não muda nada.
  expect(await desfazerExclusao(excluido)).toEqual({});
  expect(await tudo()).toEqual(antes);
});

test("desfazer não repete um filme que entrou de novo, nem recria uma lista excluída", async () => {
  await novo(FILME_550);
  await expect(criarLista(dados({ nome: "Filmes", filtro: "filme" }))).rejects.toThrow();
  await salvarPosicoes(1, { ...VAZIAS, S: [1] });
  const excluido = (await excluirItem(1))!;

  await novo(FILME_550);
  expect(await desfazerExclusao(excluido)).toEqual({
    erro: "Clube da Luta já está na sua coleção de novo.",
  });
  expect(await buscarItens()).toHaveLength(1);

  await excluirItem(2);
  await expect(excluirLista(1)).rejects.toThrow();
  expect(await desfazerExclusao(excluido)).toEqual({});
  expect((await buscarItens())[0]).toMatchObject({
    id: 1,
    vinculos: [FILME_550].map((f) => ({ fonte: f.fonte, codigo: f.codigo })),
  });
  expect(getDb().select().from(posicoes).all()).toEqual([]);
});

test("excluir o que já não existe não oferece nada para desfazer", async () => {
  expect(await excluirItem(99)).toBeNull();
});

test("a capa que chega depois só entra onde não há nenhuma", async () => {
  await novo({ titulo: "Dark", tipo: "serie", fonte: "imdb", codigo: "serie/tt5753856" });
  await guardarCapa(1, "javascript:alert(1)");
  expect(getDb().select().from(itens).get()?.capaUrl).toBeNull();
  await guardarCapa(1, "https://exemplo.com/a.jpg");
  await guardarCapa(1, "https://exemplo.com/b.jpg");
  expect(getDb().select().from(itens).get()?.capaUrl).toBe("https://exemplo.com/a.jpg");
});

test("editar um item já excluído em outra aba avisa em vez de fingir que salvou", async () => {
  await novo();
  await excluirItem(1);
  expect(await salvarItem(1, dados(FILME_550))).toEqual({
    erro: "Este item não existe mais. Ele pode ter sido excluído.",
  });
  expect(getDb().select().from(vinculos).all()).toEqual([]);
});
