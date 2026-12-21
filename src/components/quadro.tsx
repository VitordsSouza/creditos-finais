"use client";

import {
  closestCenter,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  pointerWithin,
  TouchSensor,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragOverEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useRef, useState, useTransition } from "react";
import { excluirLista, salvarPosicoes } from "@/app/acoes";
import { ORDENS } from "@/lib/filtros";
import { simplificar } from "@/lib/repetidos";
import type { Item, Lista } from "@/db/schema";
import {
  categoriaDaTecla,
  COR_DA_CATEGORIA,
  NOME_FILTRO,
  nomeCurto,
  type Posicoes,
} from "@/lib/dominio";
import {
  areaDe,
  deslocar,
  ehArea,
  mover,
  montarEstado,
  vizinhoDe,
  type Area,
  type Estado,
} from "@/lib/quadro";
import { Aviso } from "./aviso";
import { Botao, BotaoLink } from "./botao";
import { Capa, CapaEscolhivel } from "./capa";
import { Entrada, Selecao } from "./campo";
import { EditarLista } from "./nova-lista";
import { baixarImagem } from "@/lib/imagem-da-lista";
import { BotaoTier, SeloTier } from "./selo";

// O mesmo tempo dos outros movimentos do app, em milissegundos.
const ORDENS_DA_FILA = ["recentes", "nota", "titulo"] as const;
const NOME_DA_ORDEM = { recentes: "Recentes", nota: "Maior nota", titulo: "Título" };
const MOVIMENTO = 150;

// Com o mouse vale a faixa sob o cursor; dentro dela, a capa mais próxima. No teclado, o centro.
const detectarColisao: CollisionDetection = (args) => {
  const sob = pointerWithin(args);
  if (!sob.length) return closestCenter(args);
  return sob.find((c) => !ehArea(c.id)) ? sob.filter((c) => !ehArea(c.id)) : sob;
};

export function Quadro({
  lista,
  itens,
  posicoes,
}: {
  lista: Lista;
  itens: Item[];
  posicoes: Posicoes;
}) {
  const [estado, setEstado] = useState<Estado>(() =>
    montarEstado(
      posicoes,
      itens.map((i) => i.id),
    ),
  );
  const [arrastando, setArrastando] = useState<number | null>(null);
  const [marcado, setMarcado] = useState<number | null>(null);
  const antes = useRef(estado);
  const [erro, setErro] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [busca, setBusca] = useState("");
  const [imagem, setImagem] = useState<"gerando" | "falhou" | null>(null);
  const [ordem, setOrdem] = useState<(typeof ORDENS_DA_FILA)[number]>("recentes");
  const [ocupado, iniciar] = useTransition();

  const { categorias } = lista;
  const curtos = categorias.every((c) => nomeCurto(c.nome));
  const porId = new Map(itens.map((i) => [i.id, i]));
  // A fila na tela: procurada e ordenada. É ela que decide quem recebe a vez depois de classificar.
  const procurado = busca.trim() && simplificar(busca);
  const vista: Estado = {
    ...estado,
    fila: estado.fila
      .map((id) => porId.get(id)!)
      .filter((i) => !procurado || simplificar(i.titulo).includes(procurado))
      .sort(ORDENS[ordem].comparar)
      .map((i) => i.id),
  };
  const classificados = itens.length - estado.fila.length;
  const sensores = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function salvar(novo: Estado) {
    setEstado(novo);
    iniciar(async () => {
      try {
        await salvarPosicoes(
          lista.id,
          Object.fromEntries(categorias.map(({ codigo }) => [codigo, novo[codigo]])),
        );
        setErro(false);
      } catch {
        setErro(true);
      }
    });
  }

  function aoPassar({ active, over }: DragOverEvent) {
    if (!over) return;
    const id = active.id as number;
    const destino = areaDe(estado, over.id);
    if (!destino || destino === areaDe(estado, id)) return;
    const indice = ehArea(over.id) ? undefined : estado[destino].indexOf(over.id as number);
    setEstado(mover(estado, id, destino, indice));
  }

  function aoSoltar({ active, over }: DragOverEvent) {
    setArrastando(null);
    if (!over) return setEstado(antes.current);
    const area = areaDe(estado, active.id);
    if (!area) return;
    const de = estado[area].indexOf(active.id as number);
    const para = ehArea(over.id) ? de : estado[area].indexOf(over.id as number);
    salvar(para < 0 ? estado : { ...estado, [area]: arrayMove(estado[area], de, para) });
  }

  /** Alternativa ao arraste, por botões: serve para toque, mouse e teclado. */
  function enviar(id: number, destino: Area) {
    const origem = areaDe(estado, id);
    if (!origem || origem === destino) return;
    const vizinho = vizinhoDe(vista, id);
    salvar(mover(estado, id, destino));
    // Vindo da fila, já deixa a próxima capa pronta para classificar.
    if (origem === "fila") setMarcado(vizinho ?? null);
  }

  async function gerarImagem() {
    setImagem("gerando");
    try {
      const faixas = categorias.map(({ codigo, nome }, i) => ({
        nome,
        cor: COR_DA_CATEGORIA[i],
        itens: estado[codigo].map((id) => porId.get(id)!),
      }));
      await baixarImagem(lista.nome, faixas);
      setImagem(null);
    } catch {
      setImagem("falhou");
    }
  }

  function aoDeslocar(id: number, passo: -1 | 1) {
    const novo = deslocar(estado, id, passo);
    if (novo !== estado) salvar(novo);
  }

  /** Com uma capa em foco, a letra ou o número classifica e Backspace devolve para a fila. */
  function aoTeclar(e: React.KeyboardEvent, id: number) {
    if (arrastando !== null || e.ctrlKey || e.metaKey || e.altKey) return;
    const destino = e.key === "Backspace" ? "fila" : categoriaDaTecla(categorias, e.key)?.codigo;
    if (!destino || areaDe(estado, id) === destino) return;
    e.preventDefault();
    const vizinho = vizinhoDe(vista, id);
    salvar(mover(estado, id, destino));
    // Segue para a próxima capa, para classificar várias em sequência.
    if (vizinho) document.querySelector<HTMLElement>(`[data-item="${vizinho}"]`)?.focus();
  }

  const area = (a: Area) => (
    <AreaDeCapas
      id={a}
      itens={vista[a].map((id) => porId.get(id)!)}
      marcado={marcado}
      aoMarcar={setMarcado}
      aoTeclar={aoTeclar}
    />
  );
  const itemMarcado = marcado === null ? undefined : porId.get(marcado);
  const areaMarcada = marcado === null ? undefined : areaDe(estado, marcado);

  return (
    <>
      <BotaoLink variante="link" href="/tier-lists">
        Todas as tier lists
      </BotaoLink>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="titulo text-titulo break-words text-realce">{lista.nome}</h1>
          <p className="mt-1 text-suave">
            {NOME_FILTRO[lista.filtro]}
            {itens.length > 0 && ` · ${classificados} de ${itens.length} classificados`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <EditarLista lista={lista} posicoes={estado} />
          <Botao disabled={classificados === 0 || imagem === "gerando"} onClick={gerarImagem}>
            {imagem === "gerando" ? "Gerando imagem…" : "Baixar imagem"}
          </Botao>
          <Botao
            disabled={ocupado}
            onClick={() =>
              confirmando ? iniciar(() => excluirLista(lista.id)) : setConfirmando(true)
            }
          >
            {confirmando ? "Confirmar exclusão" : "Excluir lista"}
          </Botao>
        </div>
      </div>

      {imagem === "falhou" && (
        <Aviso className="mb-4 font-semibold">A imagem não foi gerada. Tente de novo.</Aviso>
      )}
      {erro && (
        <Aviso className="mb-4 font-semibold">
          A última mudança não foi salva. Confira se o servidor está rodando e mova o item de novo.
          Se continuar, recarregue a página.
        </Aviso>
      )}

      <DndContext
        id="quadro"
        sensors={sensores}
        collisionDetection={detectarColisao}
        onDragStart={({ active }) => {
          antes.current = estado;
          setArrastando(active.id as number);
        }}
        onDragOver={aoPassar}
        onDragEnd={aoSoltar}
        onDragCancel={() => {
          setArrastando(null);
          setEstado(antes.current);
        }}
      >
        {/* Uma coluna que não cresce com a fila: sem isso, no celular a página inteira rolava para o lado. */}
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="grid gap-1">
            {categorias.map(({ codigo, nome }, i) => (
              <section key={codigo} aria-label={`Categoria ${nome}`} className="flex gap-1">
                <h2 className={`shrink-0 ${curtos ? "w-14 sm:w-20" : "w-20 sm:w-28"}`}>
                  <SeloTier nome={nome} cor={COR_DA_CATEGORIA[i]} tamanho="faixa" />
                </h2>
                {area(codigo)}
              </section>
            ))}
          </div>

          {/* Sempre à vista: ao lado no desktop, presa embaixo no celular. */}
          <section
            aria-labelledby="titulo-fila"
            className="sticky bottom-0 z-10 -mx-4 cartao border border-linha max-lg:border-x-0 max-lg:border-b-0 sm:-mx-6 lg:top-topo lg:bottom-auto lg:mx-0"
          >
            <div className="p-3 sm:p-4">
              <h2 id="titulo-fila" className="font-semibold">
                Não classificados
                {estado.fila.length > 0 && (
                  <span className="font-normal text-suave"> · faltam {estado.fila.length}</span>
                )}
              </h2>
              {itens.length === 0 && (
                <p className="mt-1 text-suave">Nenhum item da coleção entra nesta lista ainda.</p>
              )}
              {estado.fila.length > 1 && (
                <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                  <Entrada
                    type="search"
                    aria-label="Procurar na fila"
                    placeholder="Procurar na fila"
                    autoComplete="off"
                    value={busca}
                    onChange={(e) => setBusca(e.target.value)}
                  />
                  <Selecao
                    aria-label="Ordem da fila"
                    value={ordem}
                    onChange={(e) => setOrdem(e.target.value as typeof ordem)}
                  >
                    {ORDENS_DA_FILA.map((o) => (
                      <option key={o} value={o}>
                        {NOME_DA_ORDEM[o]}
                      </option>
                    ))}
                  </Selecao>
                </div>
              )}
              {procurado && vista.fila.length === 0 && (
                <p role="status" className="mt-2 text-suave">
                  Nada na fila com esse nome.
                </p>
              )}
              <div className="mt-2 flex lg:max-h-[calc(100dvh-28rem)] lg:overflow-y-auto">
                {area("fila")}
              </div>

              {itemMarcado && areaMarcada ? (
                <div className="mt-3" role="group" aria-label={`Mover ${itemMarcado.titulo}`}>
                  <p className="truncate">
                    Mover <strong className="font-semibold">{itemMarcado.titulo}</strong> para
                  </p>
                  {/* No celular, muitas categorias rolam aqui dentro, para não cobrir o quadro. */}
                  <div
                    className={`-mx-1 mt-1 grid gap-1 p-1 max-lg:max-h-28 max-lg:overflow-y-auto ${
                      !curtos
                        ? "grid-cols-3"
                        : categorias.length > 7
                          ? "grid-cols-5"
                          : "grid-cols-7"
                    }`}
                  >
                    {categorias.map(({ codigo, nome }, i) => (
                      <BotaoTier
                        key={codigo}
                        nome={nome}
                        cor={COR_DA_CATEGORIA[i]}
                        ligado={areaMarcada === codigo}
                        onClick={() => enviar(itemMarcado.id, codigo)}
                      />
                    ))}
                  </div>
                  {areaMarcada !== "fila" && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      <Botao
                        disabled={estado[areaMarcada][0] === itemMarcado.id}
                        onClick={() => aoDeslocar(itemMarcado.id, -1)}
                      >
                        Antes
                      </Botao>
                      <Botao
                        disabled={estado[areaMarcada].at(-1) === itemMarcado.id}
                        onClick={() => aoDeslocar(itemMarcado.id, 1)}
                      >
                        Depois
                      </Botao>
                      <Botao onClick={() => enviar(itemMarcado.id, "fila")}>Tirar</Botao>
                    </div>
                  )}
                </div>
              ) : (
                itens.length > 0 && (
                  <p className="mt-2 text-detalhe text-suave">
                    Arraste uma capa, ou toque nela para escolher a categoria.
                    <span className="max-lg:hidden">
                      {" "}
                      No teclado, use{" "}
                      {categorias.every((c) => c.nome.length === 1)
                        ? "a letra da categoria."
                        : "os números: 1 é a primeira categoria."}
                    </span>
                  </p>
                )
              )}
            </div>
          </section>
        </div>

        <DragOverlay dropAnimation={{ duration: MOVIMENTO }}>
          {arrastando !== null && (
            <div className="rotate-3 shadow-xl">
              <Miniatura item={porId.get(arrastando)!} />
            </div>
          )}
        </DragOverlay>
      </DndContext>
    </>
  );
}

function AreaDeCapas({
  id,
  itens,
  marcado,
  aoMarcar,
  aoTeclar,
}: {
  id: Area;
  itens: Item[];
  marcado: number | null;
  aoMarcar: (id: number) => void;
  aoTeclar: (e: React.KeyboardEvent, id: number) => void;
}) {
  const { setNodeRef } = useDroppable({ id });
  return (
    <SortableContext id={id} items={itens.map((i) => i.id)} strategy={rectSortingStrategy}>
      <ul
        ref={setNodeRef}
        className={`flex min-w-0 flex-1 content-start gap-1 rounded-canto p-1 sm:min-h-26 ${
          id === "fila" ? "bg-fundo" : "bg-superficie"
        } ${
          id === "fila" && itens.length === 0 ? "min-h-11" : "min-h-23"
        } ${id === "fila" ? "overflow-x-auto lg:flex-wrap lg:overflow-visible" : "flex-wrap"}`}
      >
        {itens.map((item) => (
          <CapaArrastavel
            key={item.id}
            item={item}
            marcada={marcado === item.id}
            aoMarcar={aoMarcar}
            aoTeclar={aoTeclar}
          />
        ))}
      </ul>
    </SortableContext>
  );
}

function CapaArrastavel({
  item,
  marcada,
  aoMarcar,
  aoTeclar,
}: {
  item: Item;
  marcada: boolean;
  aoMarcar: (id: number) => void;
  aoTeclar: (e: React.KeyboardEvent, id: number) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
    transition: { duration: MOVIMENTO, easing: "ease" },
  });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`shrink-0 ${isDragging ? "opacity-30" : ""}`}
    >
      <div
        {...attributes}
        {...listeners}
        data-item={item.id}
        aria-label={item.titulo}
        aria-pressed={marcada}
        onClick={() => aoMarcar(item.id)}
        onFocus={() => aoMarcar(item.id)}
        aria-roledescription="item arrastável"
        onKeyDown={(e) => {
          listeners?.onKeyDown?.(e);
          aoTeclar(e, item.id);
        }}
        className="group cursor-grab touch-manipulation rounded-canto select-none"
      >
        <CapaEscolhivel escolhida={marcada}>
          <Miniatura item={item} />
        </CapaEscolhivel>
      </div>
    </li>
  );
}

function Miniatura({ item }: { item: Item }) {
  return (
    <div className="w-14 sm:w-16">
      <Capa item={item} compacta comNota />
    </div>
  );
}
