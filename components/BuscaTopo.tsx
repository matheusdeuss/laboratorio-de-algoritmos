"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  filtrarSugestoes,
  podeAtalhoBusca,
  proximoIndiceSugestao,
  type SearchableLesson,
} from "../lib/busca";

const LISTBOX_ID = "topo-busca-sugestoes";

function optionId(slug: string): string {
  return `topo-busca-opcao-${slug}`;
}

export function BuscaTopo({
  itens,
}: {
  readonly itens: readonly SearchableLesson[];
}): React.ReactNode {
  const router = useRouter();
  const pathname = usePathname();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [consulta, setConsulta] = useState("");
  const [aberta, setAberta] = useState(false);
  const [indiceAtivo, setIndiceAtivo] = useState(0);

  const temTexto = consulta.trim().length > 0;
  const sugestoes = useMemo(
    () => (temTexto ? filtrarSugestoes(itens, consulta) : []),
    [itens, consulta, temTexto]
  );
  const listaVisivel = aberta && temTexto;
  const indiceSeguro =
    sugestoes.length > 0
      ? Math.max(0, Math.min(indiceAtivo, sugestoes.length - 1))
      : -1;
  const opcaoAtiva =
    listaVisivel && indiceSeguro >= 0 ? sugestoes[indiceSeguro] : undefined;

  useEffect(() => {
    setAberta(false);
  }, [pathname]);

  useEffect(() => {
    const aoClicarFora = (event: PointerEvent): void => {
      const target = event.target;
      if (
        target instanceof Node &&
        containerRef.current &&
        !containerRef.current.contains(target)
      ) {
        setAberta(false);
      }
    };
    document.addEventListener("pointerdown", aoClicarFora);
    return () => document.removeEventListener("pointerdown", aoClicarFora);
  }, []);

  useEffect(() => {
    const aoTeclar = (event: KeyboardEvent): void => {
      const alvo =
        event.target instanceof HTMLElement ? event.target : null;
      if (!podeAtalhoBusca(alvo, event)) return;
      event.preventDefault();
      inputRef.current?.focus();
      if (inputRef.current && inputRef.current.value.trim().length > 0) {
        setAberta(true);
      }
    };
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, []);

  function abrirAula(href: string): void {
    setAberta(false);
    setConsulta("");
    setIndiceAtivo(0);
    inputRef.current?.blur();
    router.push(href);
  }

  function aoPressionarTecla(
    event: React.KeyboardEvent<HTMLInputElement>
  ): void {
    if (event.key === "ArrowDown") {
      if (!temTexto) return;
      event.preventDefault();
      if (!listaVisivel) {
        setAberta(true);
        setIndiceAtivo(0);
      } else {
        setIndiceAtivo((atual) =>
          proximoIndiceSugestao(atual, sugestoes.length, "down")
        );
      }
      return;
    }

    if (event.key === "ArrowUp") {
      if (!temTexto) return;
      event.preventDefault();
      if (!listaVisivel) {
        setAberta(true);
        setIndiceAtivo(Math.max(0, sugestoes.length - 1));
      } else {
        setIndiceAtivo((atual) =>
          proximoIndiceSugestao(atual, sugestoes.length, "up")
        );
      }
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      if (opcaoAtiva) {
        abrirAula(opcaoAtiva.href);
      }
      return;
    }

    if (event.key === "Escape") {
      if (listaVisivel) {
        event.preventDefault();
        setAberta(false);
      }
    }
  }

  return (
    <div ref={containerRef} className="topo-busca-wrap">
      <div className="topo-busca">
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
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          className="topo-busca-input"
          aria-label="Buscar algoritmo"
          aria-expanded={listaVisivel}
          aria-controls={LISTBOX_ID}
          aria-autocomplete="list"
          aria-activedescendant={
            opcaoAtiva ? optionId(opcaoAtiva.slug) : undefined
          }
          placeholder="Buscar algoritmo…"
          autoComplete="off"
          value={consulta}
          onChange={(event) => {
            setConsulta(event.target.value);
            setAberta(true);
            setIndiceAtivo(0);
          }}
          onFocus={() => {
            if (temTexto) setAberta(true);
          }}
          onKeyDown={aoPressionarTecla}
        />
      </div>

      {listaVisivel ? (
        sugestoes.length > 0 ? (
          <ul
            id={LISTBOX_ID}
            role="listbox"
            aria-label="Sugestões de algoritmos"
            className="topo-busca-lista"
          >
            {sugestoes.map((item, idx) => {
              const ativo = idx === indiceSeguro;
              return (
                <li
                  key={item.slug}
                  id={optionId(item.slug)}
                  role="option"
                  aria-selected={ativo}
                  className={`topo-busca-item${ativo ? " ativo" : ""}`}
                  onMouseEnter={() => setIndiceAtivo(idx)}
                  onMouseDown={(event) => {
                    event.preventDefault();
                  }}
                  onClick={() => abrirAula(item.href)}
                >
                  <span className="topo-busca-nome">{item.nome}</span>
                  <span className="topo-busca-trilha">{item.trilha}</span>
                </li>
              );
            })}
          </ul>
        ) : (
          <div
            id={LISTBOX_ID}
            role="listbox"
            aria-label="Sugestões de algoritmos"
            className="topo-busca-lista topo-busca-vazio"
          >
            <p>Nenhum algoritmo encontrado</p>
            <Link
              href="/trilhas"
              className="topo-busca-trilhas"
              onClick={() => {
                setAberta(false);
                setConsulta("");
              }}
            >
              Ver todas as trilhas
            </Link>
          </div>
        )
      ) : null}
    </div>
  );
}
