const PEDIDO = "pedir-adicionar";

/** Abre a janela do botão "Adicionar" do topo, que continua aberta quando a página muda. */
export function pedirAdicionar() {
  window.dispatchEvent(new Event(PEDIDO));
}

export function aoPedirAdicionar(abrir: () => void) {
  window.addEventListener(PEDIDO, abrir);
  return () => window.removeEventListener(PEDIDO, abrir);
}
