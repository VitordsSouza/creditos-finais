import fs from "node:fs";
import path from "node:path";
import { expect, test } from "vitest";
import { EXEMPLOS } from "@/lib/exemplos";
import { ilustracaoDe } from "@/lib/ilustracoes";

const PUBLICA = path.resolve(import.meta.dirname, "../../public");

test.each(EXEMPLOS)("$titulo tem as duas ilustrações", (exemplo) => {
  const { capa, larga } = ilustracaoDe(exemplo)!;
  for (const arquivo of [capa, larga]) {
    expect(fs.existsSync(path.join(PUBLICA, arquivo)), arquivo).toBe(true);
  }
});

test("outra obra com o mesmo título não recebe a ilustração", () => {
  expect(ilustracaoDe({ tipo: "filme", titulo: "Dark", ano: 2017 })).toBeNull();
  expect(ilustracaoDe({ tipo: "serie", titulo: "Dark", ano: 1999 })).toBeNull();
  expect(ilustracaoDe({ tipo: "serie", titulo: "Dark" })).toBeNull();
});
