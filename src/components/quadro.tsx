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
import type { Item, Lista } from "@/db/schema";
import { NOME_FILTRO, TIERS, type Posicoes } from "@/lib/dominio";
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
import { BotaoTier, SeloTier } from "./selo";

// O mesmo tempo dos outros movimentos do app, em milissegundos.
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
    const vizinho = vizinhoDe(estado, id);
    salvar(mover(estado, id, destino));
    // Vindo da fila, já deixa a próxima capa pronta para classificar.
    if (origem === "fila") setMarcado(vizinho ?? null);
  }

  function aoDeslocar(id: number, passo: -1 | 1) {
    const novo = deslocar(estado, id, passo);
    if (novo !== estado) salvar(novo);
  }

  /** Com uma capa em foco, S A B C D E F classifica e Backspace devolve para a fila. */
  function aoTeclar(e: React.KeyboardEvent, id: number) {
    if (arrastando !== null || e.ctrlKey || e.metaKey || e.altKey) return;
    const letra = e.key.toUpperCase();
    const destino = letra === "BACKSPACE" ? "fila" : ehArea(letra) ? letra : null;
    if (!destino || areaDe(estado, id) === destino) return;
    e.preventDefault();
    const vizinho = vizinhoDe(estado, id);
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
      <BotaoLink variante="link" href="/tier-lists">
        Todas as tier lists
      </BotaoLink>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="titulo text-titulo break-words text-realce">{lista.nome}</h1>
          <p className="mt-1 text-suave">{NOME_FILTRO[lista.filtro]}</p>
        </div>
        <Botao
          disabled={ocupado}
          onClick={() =>
            confirmando ? iniciar(() => excluirLista(lista.id)) : setConfirmando(true)
          }
        >
          {confirmando ? "Confirmar exclusão" : "Excluir lista"}
        </Botao>
      </div>

      {erro && (
        <Aviso className="mb-4 font-semibold">
          A última mudança não foi salva. Confira se o servidor está rodando e mova o item de novo.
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
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="grid gap-1">
            {TIERS.map((t) => (
              <section key={t} aria-label={`Tier ${t}`} className="flex gap-1">
                <h2 className="w-14 shrink-0 sm:w-20">
                  <SeloTier tier={t} tamanho="faixa" />
                </h2>
                {area(t)}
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
              </h2>
              {itens.length === 0 && (
                <p className="mt-1 text-suave">Nenhum item da coleção entra nesta lista ainda.</p>
              )}
              <div className="mt-2 flex lg:max-h-[calc(100dvh-24rem)] lg:overflow-y-auto">
                {area("fila")}
              </div>

              {itemMarcado && areaMarcada ? (
                <div className="mt-3" role="group" aria-label={`Mover ${itemMarcado.titulo}`}>
                  <p className="truncate">
                    Mover <strong className="font-semibold">{itemMarcado.titulo}</strong> para
                  </p>
                  <div className="mt-2 grid grid-cols-7 gap-1">
                    {TIERS.map((t) => (
                      <BotaoTier
                        key={t}
                        tier={t}
                        ligado={areaMarcada === t}
                        onClick={() => enviar(itemMarcado.id, t)}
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
                    Arraste uma capa, ou toque nela para escolher o tier.
                    <span className="max-lg:hidden"> No teclado, use a letra do tier.</span>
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
