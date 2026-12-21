import { Suspense } from "react";
import type { ItemDaColecao, ResumoLista } from "@/db/consultas";
import { COR_DA_CATEGORIA, NOME_TIPO } from "@/lib/dominio";
import { temIgdb } from "@/lib/igdb";
import { obraDeFora, obraNoCatalogo, type Obra } from "@/lib/obra";
import { temTmdb } from "@/lib/tmdb";
import { BotaoLink } from "./botao";
import { Capa, Fundo } from "./capa";
import { EditarItem, NotaRapida, Voltar } from "./ficha-acoes";
import { Nota, SeloTier } from "./selo";

const SOBRE = { filme: "o filme", serie: "a série", jogo: "o jogo" };

/** Nas séries, a duração é a de um episódio. */
function duracao({ tipo }: { tipo: string }, minutos: number | null) {
  if (!minutos || tipo === "jogo") return null;
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  const texto = !horas ? `${minutos} min` : resto ? `${horas} h ${resto} min` : `${horas} h`;
  return tipo === "serie" ? `episódios de ${texto}` : texto;
}

const data = (texto: string) => texto.split("-").reverse().join("/");

/** A página de um item: tudo o que se sabe dele, sem abrir o formulário. */
export function Ficha({
  item,
  colecao,
  listas,
}: {
  item: ItemDaColecao;
  colecao: ItemDaColecao[];
  /** Só as que aceitam este item. */
  listas: ResumoLista[];
}) {
  const obra = obraNoCatalogo(item.vinculos);
  const periodo =
    item.ano &&
    (obra.fim && obra.fim !== item.ano ? `de ${item.ano} a ${obra.fim}` : `de ${item.ano}`);
  const tempo = duracao(item, obra.duracao);
  const posicoes = listas.map((lista) => ({
    lista,
    // Onde o item está, contando da melhor para a pior. -1 quando falta classificar.
    ordem: lista.categorias.findIndex((c) => lista.porTier[c.codigo].some((i) => i.id === item.id)),
  }));
  const classificado = posicoes.filter((p) => p.ordem >= 0);
  const falta = posicoes.filter((p) => p.ordem < 0);

  return (
    <>
      {/* Sempre no escuro: o texto fica sobre a imagem. */}
      <section
        aria-labelledby="titulo-item"
        data-modo="escuro"
        className="relative overflow-hidden bg-fundo text-texto"
      >
        <Fundo item={item} />
        <span aria-hidden className="absolute inset-0 bg-fundo/75" />
        <div className="pagina relative z-1 pt-4 pb-12">
          <Voltar item={item} />
          <div className="mt-4 grid items-end gap-6 sm:grid-cols-[10rem_minmax(0,1fr)] lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-12">
            <div className="w-40 rounded-canto ring-1 ring-texto/30 sm:w-full">
              <Capa item={item} comSelo />
            </div>
            <div className="min-w-0">
              <h1
                id="titulo-item"
                className="titulo text-titulo text-balance break-words text-realce sm:text-faixa"
              >
                {item.titulo}
              </h1>
              {obra.original && (
                <p className="mt-1 break-words">Título original: {obra.original}</p>
              )}
              <p className="mt-2">
                {[`${NOME_TIPO[item.tipo].um} ${periodo || ""}`.trim(), tempo]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              <div className="mt-4">
                <Nota nota={item.nota} grande />
              </div>
              {item.completou100 && <p className="mt-2 font-semibold">Platinado</p>}
              <div className="mt-6 flex flex-wrap gap-2">
                <EditarItem item={item} colecao={colecao} />
                <Suspense fallback={obra.link && <LinkDaObra link={obra.link} />}>
                  <LinkDeFora item={item} obra={obra} />
                </Suspense>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="pagina grid gap-12 pt-8 pb-12 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <main className="grid max-w-prose content-start gap-12">
          <NotaRapida item={item} />
          <section aria-labelledby="titulo-sobre">
            <h2 id="titulo-sobre" className="titulo text-subtitulo text-realce">
              Sobre {SOBRE[item.tipo]}
            </h2>
            <Suspense fallback={<Sobre item={item} obra={obra} carregando />}>
              <SobreDeFora item={item} obra={obra} />
            </Suspense>
          </section>
          {(item.comentario || item.concluidoEm) && (
            <section aria-labelledby="titulo-achei">
              <h2 id="titulo-achei" className="titulo text-subtitulo text-realce">
                O que eu achei
              </h2>
              {item.comentario && (
                <p className="mt-3 break-words whitespace-pre-line">{item.comentario}</p>
              )}
              {item.concluidoEm && (
                <p className="mt-2 text-detalhe text-suave">Terminei em {data(item.concluidoEm)}</p>
              )}
            </section>
          )}
        </main>

        <aside aria-labelledby="titulo-nas-listas" className="self-start">
          <div className="cartao p-4">
            <h2 id="titulo-nas-listas" className="titulo text-subtitulo text-realce">
              Nas tier lists
            </h2>
            {listas.length === 0 ? (
              <p className="mt-2 text-suave">
                Nenhuma tier list aceita {SOBRE[item.tipo]} ainda.{" "}
                <BotaoLink variante="apoio" href="/tier-lists">
                  Criar uma
                </BotaoLink>
              </p>
            ) : classificado.length === 0 ? (
              <p className="mt-2 text-suave">Ainda não está classificado em nenhuma.</p>
            ) : (
              <ul className="mt-2 grid gap-1">
                {classificado.map(({ lista, ordem }) => (
                  <li key={lista.id}>
                    <BotaoLink
                      variante="link"
                      href={`/tier-lists/${lista.id}`}
                      className="w-full gap-2"
                    >
                      <span className="max-w-1/2 shrink-0">
                        <SeloTier
                          nome={lista.categorias[ordem].nome}
                          cor={COR_DA_CATEGORIA[ordem]}
                          tamanho="pequeno"
                        />
                      </span>
                      <span className="min-w-0 font-normal break-words">{lista.nome}</span>
                    </BotaoLink>
                  </li>
                ))}
              </ul>
            )}
            {falta.length > 0 && (
              <>
                <p className="mt-3 text-detalhe text-suave">Falta classificar em:</p>
                <ul className="grid gap-1">
                  {falta.map(({ lista }) => (
                    <li key={lista.id}>
                      <BotaoLink
                        variante="apoio"
                        href={`/tier-lists/${lista.id}`}
                        className="font-normal break-words"
                      >
                        {lista.nome}
                      </BotaoLink>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
          <p className="mt-4 text-detalhe text-suave">
            Adicionado em {item.criadoEm.toLocaleDateString("pt-BR")}.
          </p>
        </aside>
      </div>
    </>
  );
}

function LinkDaObra({ link }: { link: NonNullable<Obra["link"]> }) {
  return (
    <BotaoLink href={link.url} target="_blank" rel="noreferrer">
      Ver {link.nome === "Steam" ? "na" : "no"} {link.nome}
      <span className="sr-only"> (abre em outra aba)</span>
    </BotaoLink>
  );
}

async function LinkDeFora({ item, obra }: { item: ItemDaColecao; obra: Obra }) {
  const link = (await obraDeFora(item.vinculos)).link ?? obra.link;
  return link && <LinkDaObra link={link} />;
}

async function SobreDeFora({ item, obra }: { item: ItemDaColecao; obra: Obra }) {
  return <Sobre item={item} obra={{ ...obra, ...(await obraDeFora(item.vinculos)) }} />;
}

function Sobre({
  item,
  obra,
  carregando,
}: {
  item: ItemDaColecao;
  obra: Obra;
  carregando?: boolean;
}) {
  if (item.vinculos.length === 0) {
    return (
      <p className="mt-3 rounded-canto bg-elevada p-3">
        Este item foi preenchido à mão, então o app não sabe de qual obra se trata. Para trazer mais
        dados, escolha o título na busca, em Editar.
      </p>
    );
  }
  const jogo = item.tipo === "jogo";
  const soDaSteam = item.vinculos.every((v) => v.fonte === "steam");
  const falta = soDaSteam
    ? "Este jogo veio da Steam. Gêneros e plataformas vêm do IGDB: com a credencial, escolha o título na busca, em Editar."
    : jogo
      ? !temIgdb() && "Gêneros e plataformas aparecem com a credencial do IGDB."
      : !temTmdb() && "A sinopse em português aparece com a chave do TMDB.";
  const dados = [
    ["Duração", duracao(item, obra.duracao)],
    ["Gêneros", obra.generos.join(", ")],
    ["Plataformas", obra.plataformas.join(", ")],
  ].filter((par): par is [string, string] => Boolean(par[1]));
  const vazio = !obra.sinopse && dados.length === 0;

  return (
    <>
      {obra.sinopse && (
        <>
          <p className="mt-3">{obra.sinopse}</p>
          <p className="mt-1 text-detalhe text-suave">Sinopse do TMDB.</p>
        </>
      )}
      {dados.length > 0 && (
        <dl className="mt-4 grid grid-cols-[max-content_minmax(0,1fr)] gap-x-6 gap-y-2">
          {dados.map(([nome, valor]) => (
            <div key={nome} className="contents">
              <dt className="text-suave">{nome}</dt>
              <dd>{valor}</dd>
            </div>
          ))}
        </dl>
      )}
      {carregando ? (
        <p className="mt-3 text-suave">Buscando mais dados…</p>
      ) : (
        (falta || vazio) && (
          <p className="mt-3 text-suave">{falta || "Não há mais dados sobre este título."}</p>
        )
      )}
    </>
  );
}
