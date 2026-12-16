/** O título de uma página. Aparece igual enquanto o conteúdo carrega. */
export function Cabecalho({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="pagina pt-8">
      <h1 className="titulo text-titulo text-realce">{titulo}</h1>
      <p className="mt-1 text-suave">{children}</p>
    </div>
  );
}
