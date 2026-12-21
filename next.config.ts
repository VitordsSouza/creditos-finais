import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Ao trocar de página, o navegador às vezes pede este endereço por conta própria, e o ícone é um SVG.
  rewrites: () => [{ source: "/favicon.ico", destination: "/icon.svg" }],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
