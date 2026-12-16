import type { ComponentProps } from "react";

/** Algo que a pessoa precisa ver agora. Em className, só a disposição do conteúdo. */
export function Aviso({ className = "", ...resto }: ComponentProps<"div">) {
  return (
    <div
      role="alert"
      className={`rounded-canto border-2 border-texto p-3 ${className}`}
      {...resto}
    />
  );
}
