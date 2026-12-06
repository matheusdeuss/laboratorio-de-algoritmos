"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { SearchableLesson } from "../lib/busca";
import { BuscaTopo } from "./BuscaTopo";

const LINKS = [
  { href: "/", nome: "Início", ativo: "inicio" },
  { href: "/trilhas", nome: "Trilhas", ativo: "trilhas" },
  { href: "/arena", nome: "Arena", ativo: "arena" },
  { href: "/analise", nome: "Análise", ativo: "analise" },
  { href: "/professores", nome: "Para professores", ativo: "professores" },
] as const;

function secaoDaRota(pathname: string): string {
  if (pathname === "/") return "inicio";
  if (pathname.startsWith("/trilhas") || pathname.startsWith("/aula")) {
    return "trilhas";
  }
  return pathname.split("/")[1] ?? "";
}

export function Topo({
  itensBusca,
}: {
  readonly itensBusca: readonly SearchableLesson[];
}): React.ReactNode {
  const pathname = usePathname();
  const secao = secaoDaRota(pathname);

  if (pathname.startsWith("/embed/")) return null;

  return (
    <header className="topo">
      <div className="topo-inner">
        <Link href="/" className="topo-marca">
          <span className="topo-logo" aria-hidden="true">
            λ
          </span>
          <span>Laboratório de Algoritmos</span>
        </Link>
        <nav className="topo-nav" aria-label="Navegação principal">
          {LINKS.map((link) => {
            const ativo = secao === link.ativo;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={ativo ? "page" : undefined}
                className="topo-link"
              >
                {link.nome}
              </Link>
            );
          })}
        </nav>
        <BuscaTopo itens={itensBusca} />
      </div>
    </header>
  );
}