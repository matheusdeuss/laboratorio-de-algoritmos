"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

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

export function Topo(): React.ReactNode {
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
        <Link
          href="/trilhas#buscar-algoritmo"
          className="topo-busca"
          onClick={(event) => {
            if (pathname !== "/trilhas") return;
            const input = document.getElementById("buscar-algoritmo");
            if (input instanceof HTMLInputElement) {
              event.preventDefault();
              input.focus();
            }
          }}
        >
          <svg
            aria-hidden="true"
            width="18"
            height="18"
            viewBox="0 0 18 18"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <circle cx="8" cy="8" r="5.5" />
            <path d="M12.2 12.2 L16 16" />
          </svg>
          <span>Buscar algoritmo</span>
        </Link>
      </div>
    </header>
  );
}