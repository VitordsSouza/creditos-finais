/** A cópia guardada neste computador. O final muda com o link, para o navegador não mostrar a antiga. */
export function enderecoDaCapa(id: number, capaUrl: string) {
  let n = 0;
  for (let i = 0; i < capaUrl.length; i++) n = (Math.imul(n, 31) + capaUrl.charCodeAt(i)) >>> 0;
  return `/api/capas/${id}?v=${n.toString(36)}`;
}
