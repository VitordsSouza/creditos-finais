/** A faixa que abre cada página. Aparece igual enquanto o conteúdo carrega. */
export function Faixa({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="relative overflow-hidden bg-destaque text-sobre-destaque">
      <FaixasRetro />
      <div className="relative pagina py-8 sm:py-12">
        <h1 className="titulo text-faixa">{titulo}</h1>
        <p className="mt-1">{children}</p>
      </div>
    </div>
  );
}

/** Faixas em curva, como nas embalagens de fita virgem dos anos 70. */
function FaixasRetro() {
  const cores = ["var(--secundaria)", "var(--papel)", "var(--escura)", "var(--secundaria)"];
  return (
    <svg
      aria-hidden
      viewBox="0 0 900 120"
      preserveAspectRatio="xMinYMid slice"
      className="absolute inset-y-0 left-[62%] h-full w-[900px] sm:left-[58%]"
    >
      {cores.map((cor, i) => (
        <path
          key={cor + i}
          d={`M${14 + i * 13} -2V26A${72 - i * 13} ${72 - i * 13} 0 0 0 86 ${98 - i * 13}H902`}
          fill="none"
          stroke={cor}
          strokeWidth={13}
        />
      ))}
    </svg>
  );
}
