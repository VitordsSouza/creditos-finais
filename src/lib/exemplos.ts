import type { Tipo } from "./dominio";

type Exemplo = {
  tipo: Tipo;
  titulo: string;
  ano: number;
  nota: number | null;
  completou100?: boolean;
};

/** Itens fictícios, só para ver o app preenchido. Saem todos de uma vez em "Remover exemplos". */
export const EXEMPLOS: Exemplo[] = [
  { tipo: "serie", titulo: "Dark", ano: 2017, nota: 9 },
  { tipo: "filme", titulo: "Cidade de Deus", ano: 2002, nota: 9.5 },
  { tipo: "jogo", titulo: "Celeste", ano: 2018, nota: 9.2, completou100: true },
  { tipo: "filme", titulo: "Parasita", ano: 2019, nota: 9.1 },
  { tipo: "jogo", titulo: "Elden Ring", ano: 2022, nota: null },
  { tipo: "serie", titulo: "Ruptura", ano: 2022, nota: 8.8 },
  { tipo: "jogo", titulo: "Hades", ano: 2020, nota: 9, completou100: true },
  { tipo: "filme", titulo: "Mad Max: Estrada da Fúria", ano: 2015, nota: 8.7 },
  { tipo: "serie", titulo: "Breaking Bad", ano: 2008, nota: 9.6 },
  { tipo: "jogo", titulo: "Hollow Knight", ano: 2017, nota: 9.4, completou100: true },
  { tipo: "filme", titulo: "Duna: Parte 2", ano: 2024, nota: 8.5 },
  { tipo: "jogo", titulo: "Stardew Valley", ano: 2016, nota: 8 },
];
