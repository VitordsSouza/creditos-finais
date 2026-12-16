import type { Metadata } from "next";
import { Libre_Franklin } from "next/font/google";
import Image from "next/image";
import { Suspense } from "react";
import { AvisoDeExclusao } from "@/components/aviso-de-exclusao";
import { InlineScript } from "@/components/inline-script";
import { Topo } from "@/components/topo";
import "./globals.css";

const franklin = Libre_Franklin({
  variable: "--font-franklin",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "Créditos Finais", template: "%s | Créditos Finais" },
  description: "Notas e tier lists dos filmes, séries e jogos que você terminou.",
};

// Aplica o modo salvo antes da primeira pintura, para a tela não piscar.
const aplicarModo = `try{var m=localStorage.getItem("modo");if(m==="claro"||m==="escuro")document.documentElement.dataset.modo=m}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      data-modo="escuro"
      suppressHydrationWarning
      className={`${franklin.variable} antialiased`}
    >
      <head>
        <InlineScript html={aplicarModo} />
      </head>
      <body className="min-h-dvh">
        <Topo />
        {children}
        {/* Crédito exigido pelo TMDB. O logo não pode mudar de cor nem de proporção. */}
        <footer className="pagina flex flex-wrap items-center gap-x-4 py-8 text-detalhe text-suave">
          <a href="https://www.themoviedb.org" className="inline-flex min-h-11 items-center">
            <Image src="/tmdb.svg" alt="TMDB" width={108} height={14} unoptimized />
          </a>
          <p>
            Dados e capas de filmes e séries.{" "}
            <span lang="en">
              This product uses the TMDB API but is not endorsed or certified by TMDB.
            </span>{" "}
            Dados e capas de jogos:{" "}
            <a href="https://www.igdb.com" className="underline underline-offset-4">
              IGDB
            </a>
            .
          </p>
        </footer>
        <Suspense>
          <AvisoDeExclusao />
        </Suspense>
      </body>
    </html>
  );
}
