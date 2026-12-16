import type { Metadata } from "next";
import { Caprasimo, Libre_Franklin } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import { InlineScript } from "@/components/inline-script";
import { BotaoModo } from "@/components/botao-modo";
import "./globals.css";

const caprasimo = Caprasimo({
  variable: "--font-caprasimo",
  subsets: ["latin"],
  weight: "400",
});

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
      data-modo="claro"
      suppressHydrationWarning
      className={`${caprasimo.variable} ${franklin.variable} antialiased`}
    >
      <head>
        <InlineScript html={aplicarModo} />
      </head>
      <body className="min-h-dvh">
        <header className="sticky top-0 z-20 border-b-3 border-double border-texto bg-fundo">
          <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
            <Link href="/" className="titulo text-xl">
              Créditos Finais
            </Link>
            <nav aria-label="Principal" className="flex items-center gap-5">
              <Link
                href="/#tier-lists"
                className="inline-flex min-h-11 items-center text-sm font-medium underline-offset-4 hover:underline"
              >
                Tier lists
              </Link>
              <BotaoModo />
            </nav>
          </div>
        </header>
        {children}
        {/* Crédito exigido pelo TMDB. O logo não pode mudar de cor nem de proporção. */}
        <footer className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 px-4 py-8 text-sm text-suave sm:px-6">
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
      </body>
    </html>
  );
}
