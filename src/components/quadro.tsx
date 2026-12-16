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
import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { excluirLista, salvarPosicoes } from "@/app/acoes";
import type { Item, Lista } from "@/db/schema";
import { COR_TIER, NOME_FILTRO, TIERS, type Posicoes, type Tier } from "@/lib/dominio";
import { Capa } from "./capa";

type Area = Tier | "fila";
type Estado = Record<Area, number[]>;

const AREAS: Area[] = [...TIERS, "fila"];
const ehArea = (id: unknown): id is Area => AREAS.includes(id as Area);

function areaDe(estado: Estado, id: unknown): Area | undefined {
  return ehArea(id) ? id : AREAS.find((a) => estado[a].includes(id as number));
}

function mover(estado: Estado, id: number, destino: Area, indice = estado[destino].length): Estado {
  const origem = areaDe(estado, id);
  if (!origem) return estado;
  const novo = { ...estado, [origem]: estado[origem].filter((i) => i !== id) };
  const alvo = [...novo[destino]];
  alvo.splice(indice, 0, id);
  return { ...novo, [destino]: alvo };
}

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
  const [estado, setEstado] = useState<Estado>(() => {
    const usados = new Set(TIERS.flatMap((t) => posicoes[t]));
    return { ...posicoes, fila: itens.filter((i) => !usados.has(i.id)).map((i) => i.id) };
  });
  const [arrastando, setArrastando] = useState<number | null>(null);
  const [marcado, setMarcado] = useState<number | null>(null);
  const antes = useRef(estado);
  const [erro, setErro] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [ocupado, iniciar] = useTransition();

  const porId = new Map(itens.map((i) => [i.id, i]));
  const sensores = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function salvar(novo: Estado) {
    setEstado(novo);
    iniciar(async () => {
      try {
        const { S, A, B, C, D, E, F } = novo;
        await salvarPosicoes(lista.id, { S, A, B, C, D, E, F });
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
    const i = estado[origem].indexOf(id);
    const vizinho = estado[origem][i + 1] ?? estado[origem][i - 1];
    salvar(mover(estado, id, destino));
    // Vindo da fila, já deixa a próxima capa pronta para classificar.
    if (origem === "fila") setMarcado(vizinho ?? null);
  }

  function deslocar(id: number, passo: -1 | 1) {
    const origem = areaDe(estado, id);
    if (!origem) return;
    const de = estado[origem].indexOf(id);
    const para = de + passo;
    if (para < 0 || para >= estado[origem].length) return;
    salvar({ ...estado, [origem]: arrayMove(estado[origem], de, para) });
  }

  /** Com uma capa em foco, S A B C D E F classifica e Backspace devolve para a fila. */
  function aoTeclar(e: React.KeyboardEvent, id: number) {
    if (arrastando !== null || e.ctrlKey || e.metaKey || e.altKey) return;
    const letra = e.key.toUpperCase();
    const destino = letra === "BACKSPACE" ? "fila" : ehArea(letra) ? letra : null;
    if (!destino || areaDe(estado, id) === destino) return;
    e.preventDefault();
    const origem = areaDe(estado, id)!;
    const i = estado[origem].indexOf(id);
    const vizinho = estado[origem][i + 1] ?? estado[origem][i - 1];
    salvar(mover(estado, id, destino));
    // Segue para a próxima capa, para classificar várias em sequência.
    if (vizinho) document.querySelector<HTMLElement>(`[data-item="${vizinho}"]`)?.focus();
  }

  const area = (a: Area) => (
    <AreaDeCapas
      id={a}
      itens={estado[a].map((id) => porId.get(id)!)}
      marcado={marcado}
      aoMarcar={setMarcado}
      aoTeclar={aoTeclar}
    />
  );
  const itemMarcado = marcado === null ? undefined : porId.get(marcado);
  const areaMarcada = marcado === null ? undefined : areaDe(estado, marcado);

  return (
    <>
      <Link
        href="/"
        className="inline-flex min-h-11 items-center font-medium text-suave underline-offset-4 hover:underline"
      >
        Voltar para a coleção
      </Link>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="titulo text-2xl leading-tight break-words">{lista.nome}</h1>
          <p className="mt-0.5 text-suave">{NOME_FILTRO[lista.filtro]}</p>
        </div>
        <button
          type="button"
          disabled={ocupado}
          onClick={() =>
            confirmando ? iniciar(() => excluirLista(lista.id)) : setConfirmando(true)
          }
          className="botao border border-suave"
        >
          {confirmando ? "Confirmar exclusão" : "Excluir lista"}
        </button>
      </div>

      {erro && (
        <p
          role="alert"
          className="mb-4 rounded-[2px] border-2 border-texto px-3 py-2 font-semibold"
        >
          A última mudança não foi salva. Confira se o servidor está rodando e mova o item de novo.
        </p>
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
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="grid gap-0.5 rounded-[3px] border-3 border-double border-texto bg-linha p-0.5">
            {TIERS.map((t) => (
              <section key={t} aria-label={`Tier ${t}`} className="flex gap-0.5">
                <h2
                  className="titulo grid w-14 shrink-0 place-items-center rounded-[3px] text-xl text-black sm:w-20"
                  style={{ background: COR_TIER[t] }}
                >
                  {t}
                </h2>
                {area(t)}
              </section>
            ))}
          </div>

          {/* Sempre à vista: ao lado no desktop, presa embaixo no celular. */}
          <section
            aria-labelledby="titulo-fila"
            className="sticky bottom-0 z-10 -mx-4 border-t-3 border-double border-texto bg-fundo sm:-mx-6 lg:top-21 lg:bottom-auto lg:mx-0 lg:rounded-[3px] lg:border-3"
          >
            <div className="p-3 sm:p-5">
              <h2 id="titulo-fila" className="titulo text-base">
                Não classificados
              </h2>
              {itens.length === 0 && (
                <p className="mt-1 text-suave">Nenhum item da coleção entra nesta lista ainda.</p>
              )}
              <div className="mt-2 flex lg:max-h-[calc(100dvh-24rem)] lg:overflow-y-auto">
                {area("fila")}
              </div>

              {itemMarcado && areaMarcada ? (
                <div className="mt-3" role="group" aria-label={`Mover ${itemMarcado.titulo}`}>
                  <p className="truncate text-sm">
                    Mover <strong>{itemMarcado.titulo}</strong> para
                  </p>
                  <div className="mt-1.5 grid grid-cols-7 gap-1">
                    {TIERS.map((t) => (
                      <button
                        key={t}
                        type="button"
                        aria-label={`Tier ${t}`}
                        aria-pressed={areaMarcada === t}
                        onClick={() => enviar(itemMarcado.id, t)}
                        className="titulo grid h-11 place-items-center rounded-[3px] text-black aria-pressed:ring-3 aria-pressed:ring-texto aria-pressed:ring-inset"
                        style={{ background: COR_TIER[t] }}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                  {areaMarcada !== "fila" && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={estado[areaMarcada][0] === itemMarcado.id}
                        onClick={() => deslocar(itemMarcado.id, -1)}
                        className="botao border border-suave"
                      >
                        Antes
                      </button>
                      <button
                        type="button"
                        disabled={estado[areaMarcada].at(-1) === itemMarcado.id}
                        onClick={() => deslocar(itemMarcado.id, 1)}
                        className="botao border border-suave"
                      >
                        Depois
                      </button>
                      <button
                        type="button"
                        onClick={() => enviar(itemMarcado.id, "fila")}
                        className="botao border border-suave"
                      >
                        Tirar
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                itens.length > 0 && (
                  <p className="mt-2 text-sm text-suave">
                    Arraste uma capa, ou toque nela para escolher o tier.
                    <span className="max-lg:hidden"> No teclado, use a letra do tier.</span>
                  </p>
                )
              )}
            </div>
          </section>
        </div>

        <DragOverlay>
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
        className={`flex min-w-0 flex-1 content-start gap-1 rounded-[2px] bg-superficie p-1 sm:min-h-26 ${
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
        className={`cursor-grab touch-manipulation rounded-[3px] select-none focus:outline-none ${
          marcada ? "ring-2 ring-texto ring-offset-2 ring-offset-fundo" : ""
        }`}
      >
        <Miniatura item={item} />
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
