import React from "react";
import Link from "next/link";

export default function NotFound(): React.ReactNode {
  return (
    <main className="nao-encontrada">
      <h1>Página ou algoritmo não encontrado</h1>
      <p>Confira o endereço ou escolha um algoritmo nas trilhas.</p>
      <div>
        <Link href="/trilhas" className="botao-primario">
          Ver as trilhas
        </Link>
        <Link href="/">Voltar ao início</Link>
      </div>
    </main>
  );
}
