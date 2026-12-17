// Garante que as telas só usam as medidas do sistema visual (PROJETO.md, seção 4).
import fs from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";

const RAIZ = path.resolve(import.meta.dirname, "../../src");

const LETRAS = ["faixa", "titulo", "subtitulo", "entrada", "corpo", "detalhe"];
const CORES =
  /^(destaque|secundaria(-sobre|-apertada)?|sobre-destaque|sobre-secundaria|escura|fundo|texto|superficie|elevada|linha|suave|realce|estrela|current|transparent)(\/\d+)?$/;
/** Passos de 4 pixels; "px" é a linha fina; topo, barra e gaveta são alturas fixas da página. */
const ESPACOS = /^(0|px|1|2|3|4|6|8|12|auto|topo|barra|gaveta)$/;
const PALAVRAS_DE_TEXTO = /^(left|center|right|balance|pretty|wrap|nowrap)$/;
const PALAVRAS_DE_BORDA = /^(solid|dashed|double|none)$/;

/** Diz o que há de errado com uma classe, ou nada. */
function problema(classe: string): string | undefined {
  // Tira as variantes (lg:, sobre:, group-sobre:) e o sinal de menos.
  const nome = classe.replace(/^([a-z-]+(\[[^\]]*\])?:)+/, "").replace(/^-/, "");
  let m: RegExpMatchArray | null;

  if ((m = nome.match(/^(?:[pm][trblxyse]?|gap(?:-[xy])?|space-[xy]|scroll-[pm][trblxy]?)-(.+)$/)))
    return ESPACOS.test(m[1]) ? undefined : "espaço fora da escala";
  if ((m = nome.match(/^text-(.+)$/)))
    return LETRAS.includes(m[1]) || CORES.test(m[1]) || PALAVRAS_DE_TEXTO.test(m[1])
      ? undefined
      : "letra ou cor de texto fora do sistema";
  if ((m = nome.match(/^font-(.+)$/)))
    return /^(normal|semibold)$/.test(m[1]) ? undefined : "peso de letra fora do sistema";
  if (/^(leading|tracking)-/.test(nome)) return "a altura da linha vem junto com a letra";
  if ((m = nome.match(/^rounded(?:-(?:[trblse]|[tb][lr]))?(?:-(.+))?$/)))
    return /^(canto|cartao|pleno)$/.test(m[1]) ? undefined : "canto fora do sistema";
  if ((m = nome.match(/^(?:border|ring|outline|divide)(?:-[trblxyse])?-(.+)$/))) {
    if (/^(offset-2|inset)$/.test(m[1]) || PALAVRAS_DE_BORDA.test(m[1])) return;
    // Espessuras de 0 a 3, ou só o lado (border-t, divide-y), que vale 1.
    return /^([0-3]|[trblxy])$/.test(m[1]) || CORES.test(m[1])
      ? undefined
      : "moldura fora do sistema";
  }
  if ((m = nome.match(/^(?:bg|accent|fill|stroke|decoration)-(.+)$/)))
    return CORES.test(m[1]) || /^(none|2|3|dashed)$/.test(m[1]) ? undefined : "cor fora do sistema";
  if (/^(duration|ease|delay|animate)-/.test(nome) || nome === "transition-all")
    return "movimento fora do sistema";
}

/** Toda palavra dentro de aspas ou crases. O que não for classe simplesmente não combina com nada. */
function classes(codigo: string) {
  const semComentarios = codigo.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  return [...semComentarios.matchAll(/"([^"\n]*)"|`([^`]*)`/g)]
    .flatMap((m) => (m[1] ?? m[2]).split(/[\s"'`${}]+/))
    .filter((palavra) => palavra && palavra !== "pt-BR");
}

const arquivos = fs
  .readdirSync(RAIZ, { recursive: true, encoding: "utf8" })
  .filter((nome) => nome.endsWith(".tsx"))
  .map((nome) => ({
    nome: nome.replaceAll("\\", "/"),
    codigo: fs.readFileSync(path.join(RAIZ, nome), "utf8"),
  }));

// O título dentro da estampa acompanha o tamanho da capa, por isso não segue a escala.
const PROPORCIONAIS = ["p-[8cqi]", "leading-[1.05]"];

test.each(arquivos)("$nome usa só as medidas do sistema", ({ nome, codigo }) => {
  const soltas = classes(codigo)
    .filter((c) => !(nome === "components/capa.tsx" && PROPORCIONAIS.includes(c)))
    .flatMap((c) => {
      const motivo = problema(c);
      return motivo ? [`${c}: ${motivo}`] : [];
    });
  expect(soltas).toEqual([]);
});

test.each(arquivos)("$nome não tem cor escrita à mão", ({ codigo }) => {
  expect(codigo.match(/#[0-9a-f]{3,8}\b|\b(rgb|hsl|oklch|oklab)a?\(/gi) ?? []).toEqual([]);
});

test("só os componentes do sistema criam botões e campos", () => {
  // Estes têm desenho próprio: o campo com sugestões e as capas que se escolhem.
  const permitidos = ["botao", "campo", "selo"].map((c) => `components/${c}.tsx`);
  const comCapa = ["components/colecao.tsx", "components/destaque.tsx", "app/sistema/vitrine.tsx"];
  for (const { nome, codigo } of arquivos) {
    if (permitidos.includes(nome)) continue;
    const botoes = codigo.match(/<button\b/g)?.length ?? 0;
    expect(botoes, `<button> em ${nome}`).toBeLessThanOrEqual(comCapa.includes(nome) ? 1 : 0);
    expect(codigo.match(/<(select|textarea)\b|<input(?! type="hidden")/g) ?? [], nome).toEqual([]);
  }
});

describe("o próprio teste", () => {
  test.each([
    "p-5",
    "sm:p-5",
    "lg:hover:mt-1.5",
    "-mx-5",
    "gap-x-[7px]",
    "text-sm",
    "text-[0.8125rem]",
    "text-black",
    "font-bold",
    "leading-tight",
    "rounded",
    "rounded-[3px]",
    "rounded-tl-lg",
    "border-4",
    "ring-offset-3",
    "bg-red-500",
    "bg-[#fff]",
    "duration-300",
    "transition-all",
  ])("recusa %s", (classe) => expect(problema(classe)).toBeDefined());

  test.each([
    "p-4",
    "sm:p-6",
    "-mx-4",
    "px-px",
    "text-corpo",
    "aria-pressed:text-texto",
    "text-left",
    "font-semibold",
    "rounded-canto",
    "rounded-tl-canto",
    "rounded-cartao",
    "border",
    "border-2",
    "border-suave",
    "max-lg:border-x-0",
    "group-sobre:-translate-y-1",
    "scroll-mt-topo",
    "ring-texto/40",
    "placeholder:text-texto/60",
    "grid",
  ])("aceita %s", (classe) => expect(problema(classe)).toBeUndefined());
});
