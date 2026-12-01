import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Laboratório de Algoritmos",
  description:
    "Visualizador passo a passo de algoritmos de ordenação, busca, grafos e programação dinâmica com análise de complexidade e Tutor Inteligente.",
};

export default function RootLayout({
  children,
}: {
  readonly children: React.ReactNode;
}): React.ReactNode {
  return (
    <html lang="pt-BR">
      <body>
        <header className="site-header">
          <div className="container site-header-inner">
            <Link href="/" className="brand-link">
              <span className="brand-badge" aria-hidden="true">
                λ
              </span>
              <span>Laboratório de Algoritmos</span>
            </Link>
            <nav className="nav-links" aria-label="Navegação principal">
              <Link href="/" className="pill-btn">
                Catálogo
              </Link>
              <Link href="/#arena" className="pill-btn">
                Modo Arena
              </Link>
            </nav>
          </div>
        </header>
        <main className="container" style={{ paddingTop: 18, paddingBottom: 48 }}>
          {children}
        </main>
      </body>
    </html>
  );
}
