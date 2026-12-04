import type { Metadata } from "next";
import { Topo } from "../components/Topo";
import "./globals.css";
import "./v2.css";

export const metadata: Metadata = {
  title: "Laboratório de Algoritmos",
  description:
    "Veja algoritmos de ordenação, busca, grafos e programação dinâmica rodarem passo a passo, preveja o próximo movimento e compare o custo.",
};

export default function RootLayout({
  children,
}: {
  readonly children: React.ReactNode;
}): React.ReactNode {
  return (
    <html lang="pt-BR">
      <body>
        <Topo />
        {children}
      </body>
    </html>
  );
}