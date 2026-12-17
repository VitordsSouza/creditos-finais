export const SEM_FILTROS = { tipo: null, nota: null, decada: null };

/** Os filtros e a ficha aberta ficam no endereço: dá para voltar a eles e chegar por um link. */
export function mudarEndereco(mudancas: {
  tipo?: string | null;
  nota?: string | null;
  decada?: string | null;
  item?: number | null;
}) {
  const busca = new URLSearchParams(window.location.search);
  for (const [nome, valor] of Object.entries(mudancas)) {
    if (valor === null) busca.delete(nome);
    else busca.set(nome, String(valor));
  }
  window.history.replaceState(null, "", busca.size ? `?${busca}` : window.location.pathname);
}
