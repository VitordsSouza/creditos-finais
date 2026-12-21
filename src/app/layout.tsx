import type { Metadata } from "next";
import { Libre_Franklin } from "next/font/google";
import Image from "next/image";
import { Suspense } from "react";
import { AvisoDeExclusao } from "@/components/aviso-de-exclusao";
import { SituacaoDoCatalogo } from "@/components/catalogo";
import { InlineScript } from "@/components/inline-script";
import { Topo } from "@/components/topo";
import "./globals.css";

const franklin = Libre_Franklin({
  variable: "--font-franklin",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "Créditos Finais", template: "%s | Créditos Finais" },
  description: "Notas e tier lists dos seus filmes, séries e jogos.",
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
        <footer className="pagina py-8 text-detalhe text-suave">
          <SituacaoDoCatalogo />
          {/* Créditos exigidos por cada fonte. O logo do TMDB não pode mudar de cor nem de proporção. */}
          <div className="flex flex-wrap items-center gap-x-4">
            <a href="https://www.themoviedb.org" className="inline-flex min-h-11 items-center">
              <Image src="/tmdb.svg" alt="TMDB" width={108} height={14} unoptimized />
            </a>
            <p lang="en">
              This product uses the TMDB API but is not endorsed or certified by TMDB. Information
              courtesy of{" "}
              <a href="https://www.imdb.com" className="underline underline-offset-4">
                IMDb
              </a>{" "}
              (https://www.imdb.com). Used with permission.
            </p>
            <p>
              Capas de{" "}
              <a href="https://www.tvmaze.com" className="underline underline-offset-4">
                TVmaze
              </a>{" "}
              e{" "}
              <a href="https://www.omdbapi.com" className="underline underline-offset-4">
                OMDb
              </a>
              . Jogos:{" "}
              <a href="https://www.igdb.com" className="underline underline-offset-4">
                IGDB
              </a>{" "}
              e{" "}
              <a href="https://store.steampowered.com" className="underline underline-offset-4">
                Steam
              </a>
              . Este app não é da Valve nem tem o apoio dela.
            </p>
          </div>
        </footer>
        <Suspense>
          <AvisoDeExclusao />
        </Suspense>
      </body>
    </html>
  );
}
