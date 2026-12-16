import type { Tipo, Vinculo } from "./dominio";

type Conhecido = {
  id: number;
  tipo: Tipo;
  titulo: string;
  ano: number | null;
  exemplo: boolean;
  vinculos: Vinculo[];
};

type Candidato = {
  /** Nulo quando está sendo adicionado agora. */
  id: number | null;
  tipo: Tipo;
  titulo: string;
  ano: number | null;
  vinculo: Vinculo | null;
};

/** Iguala "Pokémon: Red" e "pokemon red". Um título só de símbolos continua como está. */
export function simplificar(titulo: string) {
  const letras = titulo
    .normalize("NFD")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
  return letras || titulo.trim();
}

/**
 * Procura na coleção um item que seja o mesmo. "certeza" quer dizer mesmo código na mesma fonte;
 * sem ela, só o título coincide e quem decide é a pessoa.
 */
export function acharRepetido<T extends Conhecido>(
  novo: Candidato,
  colecao: T[],
): { item: T; certeza: boolean } | null {
  const outros = colecao.filter((i) => i.id !== novo.id);
  const { vinculo } = novo;

  if (vinculo) {
    const item = outros.find((i) =>
      i.vinculos.some((v) => v.fonte === vinculo.fonte && v.codigo === vinculo.codigo),
    );
    if (item) return { item, certeza: true };
  }

  // Ao editar, a pessoa já decidiu: avisar de novo a cada mudança de nota só atrapalharia.
  if (novo.id !== null) return null;

  const titulo = simplificar(novo.titulo);
  const item = outros.find(
    (i) =>
      !i.exemplo &&
      i.tipo === novo.tipo &&
      simplificar(i.titulo) === titulo &&
      (!i.ano || !novo.ano || i.ano === novo.ano) &&
      // Códigos diferentes na mesma fonte provam que são obras diferentes.
      !i.vinculos.some((v) => v.fonte === vinculo?.fonte),
  );
  return item ? { item, certeza: false } : null;
}
