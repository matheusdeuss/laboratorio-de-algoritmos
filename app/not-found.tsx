import React from "react";
import Link from "next/link";

export default function NotFound(): React.ReactNode {
  return (
    <div className="card" style={{ marginTop: 32, textAlign: "center" }}>
      <h1 style={{ marginTop: 0 }}>Página ou algoritmo não encontrado</h1>
      <p style={{ color: "var(--text-secondary)" }}>
        Verifique o endereço ou escolha um dos algoritmos disponíveis no catálogo principal.
      </p>
      <Link href="/" className="primary-btn">
        Voltar ao Laboratório
      </Link>
    </div>
  );
}
