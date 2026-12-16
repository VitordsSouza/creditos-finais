import type { Item } from "@/db/schema";
import { EXEMPLOS } from "./exemplos";

const chave = (i: { tipo: string; titulo: string; ano?: number | null }) =>
  `${i.tipo} ${i.titulo} ${i.ano}`;

const COM_ILUSTRACAO = new Set(EXEMPLOS.map(chave));

/**
 * Os exemplos têm ilustrações próprias, em public/exemplos: uma em pé, de capa, e uma deitada, para o
 * destaque. Servem enquanto o item não tem uma capa de verdade.
 */
export function ilustracaoDe(item: Pick<Item, "tipo" | "titulo"> & { ano?: number | null }) {
  if (!COM_ILUSTRACAO.has(chave(item))) return null;
  const nome = item.titulo
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-");
  return { capa: `/exemplos/${nome}.svg`, larga: `/exemplos/${nome}-larga.svg` };
}
