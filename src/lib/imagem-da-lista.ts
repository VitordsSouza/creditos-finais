import type { Item } from "@/db/schema";
import { nomeCurto } from "./dominio";
import { enderecoDaCapa } from "./endereco-da-capa";
import { ilustracaoDe } from "./ilustracoes";

const LARGURA = 1200;
const MARGEM = 40;
const CAPA = { largura: 80, altura: 120 };
const ESPACO = 6;

/** As cores do modo escuro, já resolvidas pelo navegador: a imagem é sempre escura, como o destaque. */
function cores() {
  const caixa = document.createElement("div");
  caixa.dataset.modo = "escuro";
  caixa.hidden = true;
  document.body.append(caixa);
  const ler = (variavel: string) => {
    caixa.style.color = `var(${variavel})`;
    return getComputedStyle(caixa).color;
  };
  const resultado = {
    fundo: ler("--fundo"),
    texto: ler("--texto"),
    suave: ler("--suave"),
    realce: ler("--realce"),
    superficie: ler("--superficie"),
    filme: ler("--destaque"),
    serie: ler("--secundaria"),
    jogo: ler("--elevada"),
  };
  caixa.remove();
  return resultado;
}

/** Só endereços deste computador: uma imagem de outro site impediria o navegador de gerar o arquivo. */
async function carregar(item: Item) {
  const enderecos = [
    ...(item.capaUrl ? [enderecoDaCapa(item.id, item.capaUrl)] : []),
    ...(ilustracaoDe(item) ? [ilustracaoDe(item)!.capa] : []),
  ];
  for (const endereco of enderecos) {
    const imagem = new Image();
    imagem.src = endereco;
    try {
      await imagem.decode();
      return imagem;
    } catch {
      // Tenta o próximo.
    }
  }
  return null;
}

function quebrar(ctx: CanvasRenderingContext2D, texto: string, largura: number) {
  const linhas: string[] = [];
  for (const palavra of texto.split(/\s+/)) {
    const ultima = linhas.at(-1);
    if (ultima !== undefined && ctx.measureText(`${ultima} ${palavra}`).width <= largura) {
      linhas[linhas.length - 1] = `${ultima} ${palavra}`;
    } else linhas.push(palavra);
    // Uma palavra maior que a linha continua na de baixo, em vez de sair espremida.
    while (ctx.measureText(linhas.at(-1)!).width > largura) {
      const letras = [...linhas.pop()!];
      let cabem = letras.length - 1;
      while (cabem > 1 && ctx.measureText(letras.slice(0, cabem).join("")).width > largura) cabem--;
      linhas.push(letras.slice(0, cabem).join(""), letras.slice(cabem).join(""));
      if (cabem <= 1) break;
    }
  }
  return linhas;
}

export type Faixa = { nome: string; cor: string; itens: Item[] };

/** Desenha a lista e devolve o PNG. A fila de não classificados não entra. */
export async function desenharLista(nome: string, faixas: Faixa[], hoje = new Date()) {
  const c = cores();
  const fonte = getComputedStyle(document.body).fontFamily;
  const imagens = new Map(
    await Promise.all(
      faixas.flatMap((f) => f.itens).map(async (i) => [i.id, await carregar(i)] as const),
    ),
  );

  // Com um nome comprido, a coluna dos nomes alarga e cabem menos capas por linha.
  const curtos = faixas.every((f) => nomeCurto(f.nome));
  const rotulo = curtos ? 96 : 160;
  const porLinha = Math.floor((LARGURA - 2 * MARGEM - rotulo - ESPACO) / (CAPA.largura + ESPACO));
  const alturas = faixas.map(
    ({ itens }) =>
      Math.max(1, Math.ceil(itens.length / porLinha)) * (CAPA.altura + ESPACO) + ESPACO,
  );
  const topo = MARGEM + 56;
  const altura = topo + alturas.reduce((s, a) => s + a + 4, 0) + 48 + MARGEM;

  const canvas = document.createElement("canvas");
  canvas.width = LARGURA;
  canvas.height = altura;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = c.fundo;
  ctx.fillRect(0, 0, LARGURA, altura);
  ctx.textBaseline = "top";
  ctx.fillStyle = c.realce;
  ctx.font = `700 32px ${fonte}`;
  ctx.fillText(nome, MARGEM, MARGEM, LARGURA - 2 * MARGEM);

  let y = topo;
  faixas.forEach(({ nome, cor, itens }, n) => {
    const alturaDaFaixa = alturas[n];
    ctx.fillStyle = cor;
    ctx.beginPath();
    ctx.roundRect(MARGEM, y, rotulo, alturaDaFaixa, 6);
    ctx.fill();
    ctx.fillStyle = "#000";
    const [corpo, linha] = nomeCurto(nome) ? [28, 32] : [18, 22];
    ctx.font = `700 ${corpo}px ${fonte}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const linhas = quebrar(ctx, nome, rotulo - 12);
    linhas.forEach((texto, l) => {
      const meio = y + alturaDaFaixa / 2 + (l - (linhas.length - 1) / 2) * linha;
      ctx.fillText(texto, MARGEM + rotulo / 2, meio, rotulo - 12);
    });
    ctx.textAlign = "left";
    ctx.textBaseline = "top";

    const x0 = MARGEM + rotulo + 4;
    ctx.fillStyle = c.superficie;
    ctx.beginPath();
    ctx.roundRect(x0, y, LARGURA - MARGEM - x0, alturaDaFaixa, 6);
    ctx.fill();

    itens.forEach((item, i) => {
      const x = x0 + ESPACO + (i % porLinha) * (CAPA.largura + ESPACO);
      const yc = y + ESPACO + Math.floor(i / porLinha) * (CAPA.altura + ESPACO);
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x, yc, CAPA.largura, CAPA.altura, 4);
      ctx.clip();
      const imagem = imagens.get(item.id);
      if (imagem) {
        // Como object-fit: cover, cortando o que sobra.
        const escala = Math.max(CAPA.largura / imagem.width, CAPA.altura / imagem.height);
        const w = imagem.width * escala;
        const h = imagem.height * escala;
        ctx.drawImage(imagem, x + (CAPA.largura - w) / 2, yc + (CAPA.altura - h) / 2, w, h);
      } else {
        // Sem imagem, a cor do tipo e o título, como a estampa do app.
        ctx.fillStyle = c[item.tipo];
        ctx.fillRect(x, yc, CAPA.largura, CAPA.altura);
        ctx.fillStyle = item.tipo === "jogo" ? c.texto : "#000";
        ctx.font = `700 12px ${fonte}`;
        quebrar(ctx, item.titulo, CAPA.largura - 12)
          .slice(0, 6)
          .forEach((linha, l) => ctx.fillText(linha, x + 6, yc + 6 + l * 14, CAPA.largura - 12));
      }
      ctx.restore();
    });
    y += alturaDaFaixa + 4;
  });

  ctx.fillStyle = c.suave;
  ctx.font = `400 15px ${fonte}`;
  ctx.fillText(`Créditos Finais · ${hoje.toLocaleDateString("pt-BR")}`, MARGEM, y + 20);

  return new Promise<Blob>((pronto, falhou) =>
    canvas.toBlob((png) => (png ? pronto(png) : falhou(new Error("PNG vazio"))), "image/png"),
  );
}

/** O nome do arquivo sai do nome da lista, sem acentos nem espaços. */
export function nomeDoArquivo(nome: string) {
  const simples = nome
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${simples || "tier-list"}.png`;
}

export async function baixarImagem(nome: string, faixas: Faixa[]) {
  const png = await desenharLista(nome, faixas);
  const link = document.createElement("a");
  link.href = URL.createObjectURL(png);
  link.download = nomeDoArquivo(nome);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
