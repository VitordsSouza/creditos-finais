const PEDIDO = "pedir-adicionar";

/**
 * Abre a janela do botão "Adicionar" do topo, que continua aberta quando a página muda. Um título já
 * chega escrito e procurado.
 */
export function pedirAdicionar(titulo = "") {
  window.dispatchEvent(new CustomEvent(PEDIDO, { detail: titulo }));
}

export function aoPedirAdicionar(abrir: (titulo: string) => void) {
  const ouvir = (e: Event) => abrir((e as CustomEvent<string>).detail);
  window.addEventListener(PEDIDO, ouvir);
  return () => window.removeEventListener(PEDIDO, ouvir);
}
