// Cópia de segurança da coleção. Uso: npm run copia, npm run restaurar.
// Roda direto no Node, sem compilar, então os imports daqui precisam da extensão .ts.
import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { arquivoDoBanco } from "../src/db/arquivo.ts";

/** Erro esperado: a mensagem basta, sem o rastro técnico. */
export class ErroDeCopia extends Error {}

const COPIA = "colecao";
const ANTES = "antes-de-restaurar";

function carimbo() {
  // 2026-12-16-153045-123: ordena sozinho e não tem caractere proibido no Windows.
  const d = new Date();
  const n = (valor: number, casas = 2) => String(valor).padStart(casas, "0");
  return (
    `${d.getFullYear()}-${n(d.getMonth() + 1)}-${n(d.getDate())}-` +
    `${n(d.getHours())}${n(d.getMinutes())}${n(d.getSeconds())}-${n(d.getMilliseconds(), 3)}`
  );
}

/** Abre só para leitura, confere se está íntegro e se é mesmo uma coleção. */
function contarItens(arquivo: string) {
  let db: Database.Database | undefined;
  try {
    db = new Database(arquivo, { readonly: true, fileMustExist: true });
    if (db.pragma("integrity_check", { simple: true }) !== "ok") throw new Error("corrompido");
    return (db.prepare("select count(*) as n from itens").get() as { n: number }).n;
  } catch {
    throw new ErroDeCopia(`${path.basename(arquivo)} está danificado ou não é uma coleção.`);
  } finally {
    db?.close();
  }
}

/** Usa o backup do próprio SQLite, que é seguro mesmo com o app aberto. */
async function transferir(origem: string, destino: string) {
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  const db = new Database(origem, { readonly: true, fileMustExist: true });
  try {
    await db.backup(destino);
  } finally {
    db.close();
  }
}

export async function copiar(banco: string, pasta: string, prefixo = COPIA) {
  if (!fs.existsSync(banco)) throw new ErroDeCopia("Ainda não há coleção para copiar.");
  const destino = path.join(pasta, `${prefixo}-${carimbo()}.db`);
  await transferir(banco, destino);

  // Deixa a cópia em um arquivo só, sem os auxiliares -wal e -shm.
  const copia = new Database(destino);
  copia.pragma("journal_mode = DELETE");
  copia.close();
  return { arquivo: destino, itens: contarItens(destino) };
}

/** Da mais nova para a mais antiga. */
export function listar(pasta: string) {
  if (!fs.existsSync(pasta)) return [];
  return fs
    .readdirSync(pasta)
    .filter((nome) => nome.endsWith(".db"))
    .map((nome) => ({ nome, quando: fs.statSync(path.join(pasta, nome)).mtime }))
    .sort((a, b) => b.quando.getTime() - a.quando.getTime());
}

/** Troca a coleção atual pela da cópia. A atual é copiada antes, para dar para voltar atrás. */
export async function restaurar(banco: string, pasta: string, escolha: string) {
  const nome =
    escolha === "ultima"
      ? listar(pasta).find((c) => c.nome.startsWith(`${COPIA}-`))?.nome
      : path.basename(escolha);
  const origem = nome && path.join(pasta, nome);
  if (!origem || !fs.existsSync(origem)) throw new ErroDeCopia("Essa cópia não existe.");

  const itens = contarItens(origem);
  const anterior = fs.existsSync(banco) ? await copiar(banco, pasta, ANTES) : null;
  await transferir(origem, banco);
  return { origem, itens, anterior: anterior?.arquivo ?? null };
}

const contagem = (n: number) => (n === 1 ? "1 item" : `${n} itens`);

async function executar([comando, escolha]: string[]) {
  const banco = arquivoDoBanco();
  const pasta = path.join(process.cwd(), "backups");
  const curto = (arquivo: string) => path.relative(process.cwd(), arquivo);

  if (comando === "copiar") {
    const { arquivo, itens } = await copiar(banco, pasta);
    console.log(`Cópia feita em ${curto(arquivo)}, com ${contagem(itens)}.`);
    console.log("Guarde uma cópia fora deste computador também.");
  } else if (escolha) {
    const { origem, itens, anterior } = await restaurar(banco, pasta, escolha);
    console.log(`Coleção restaurada de ${curto(origem)}, com ${contagem(itens)}.`);
    if (anterior) console.log(`A coleção que estava em uso ficou em ${curto(anterior)}.`);
    console.log("Se o app estiver aberto, feche e abra de novo.");
  } else {
    const copias = listar(pasta);
    if (!copias.length) throw new ErroDeCopia("Nenhuma cópia ainda. Faça uma com: npm run copia");
    console.log("Cópias, da mais nova para a mais antiga:\n");
    for (const c of copias) console.log(`  ${c.nome}   ${c.quando.toLocaleString("pt-BR")}`);
    console.log("\nPara restaurar a última: npm run restaurar ultima");
    console.log("Para restaurar outra:    npm run restaurar NOME-DO-ARQUIVO");
  }
}

if (import.meta.main) {
  // O app também lê este arquivo, que pode mudar o lugar do banco.
  if (fs.existsSync(".env.local")) process.loadEnvFile(".env.local");
  executar(process.argv.slice(2)).catch((erro) => {
    console.error(erro instanceof ErroDeCopia ? erro.message : erro);
    process.exitCode = 1;
  });
}
