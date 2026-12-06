"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { AlgorithmCategory, Discipline } from "../lib/types";
import type { CatalogEntry, DisciplineInfo, Track } from "../lib/catalog";
import { Capa } from "./Capa";

function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function TrilhasExplorer({
  trilhas,
  entradas,
  disciplinas,
  totalProntos,
}: {
  readonly trilhas: readonly Track[];
  readonly entradas: readonly CatalogEntry[];
  readonly disciplinas: readonly DisciplineInfo[];
  readonly totalProntos: number;
}): React.ReactNode {
  const [disciplina, setDisciplina] = useState<Discipline | "">("");
  const [trilha, setTrilha] = useState<AlgorithmCategory | "">("");
  const [busca, setBusca] = useState("");
  const buscaRef = useRef<HTMLInputElement>(null);
  const consulta = normalizar(busca.trim());

  useEffect(() => {
    const focusSearch = (): void => {
      if (window.location.hash === "#buscar-algoritmo") {
        buscaRef.current?.focus();
      }
    };
    focusSearch();
    window.addEventListener("hashchange", focusSearch);
    return () => window.removeEventListener("hashchange", focusSearch);
  }, []);

  const secoes = useMemo(
    () =>
      trilhas
        .filter((track) => !trilha || track.id === trilha)
        .map((track) => ({
          track,
          itens: entradas.filter(
            (entry) =>
              entry.trilhas.includes(track.id) &&
              (!disciplina || entry.disciplinas.includes(disciplina)) &&
              (!consulta ||
                normalizar(
                  `${entry.nome} ${entry.slug} ${entry.texto} ${track.nome} ${
                    ["bfs", "dfs", "dijkstra"].includes(entry.slug)
                      ? "menor caminho"
                      : ""
                  }`
                ).includes(consulta))
          ),
        }))
        .filter((secao) => secao.itens.length > 0),
    [trilhas, entradas, disciplina, trilha, consulta]
  );

  function limpar(): void {
    setDisciplina("");
    setTrilha("");
    setBusca("");
  }

  return (
    <main className="trilhas-pagina">
      <header className="trilhas-cabecalho">
        <h1>Trilhas</h1>
        <p>
          {entradas.length} aulas em {trilhas.length} trilhas, {totalProntos}{" "}
          prontas para estudar agora. Em cada uma, o primeiro é o mais simples e
          prepara você para os próximos.
        </p>
      </header>

      <div className="trilhas-filtros">
        <div
          className="filtros-disciplina"
          role="group"
          aria-label="Filtrar por disciplina"
        >
          <button
            type="button"
            aria-pressed={disciplina === ""}
            onClick={() => setDisciplina("")}
          >
            Todas as disciplinas
          </button>
          {disciplinas.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={disciplina === item.id}
              onClick={() => setDisciplina(item.id)}
            >
              {item.nome}
            </button>
          ))}
        </div>
        <label className="campo-label">
          Trilha
          <select
            className="campo-select"
            value={trilha}
            onChange={(event) =>
              setTrilha(event.target.value as AlgorithmCategory | "")
            }
          >
            <option value="">Todas</option>
            {trilhas.map((track) => (
              <option key={track.id} value={track.id}>
                {track.nome}
              </option>
            ))}
          </select>
        </label>
        <label className="campo-label">
          Buscar algoritmo
          <input
            ref={buscaRef}
            id="buscar-algoritmo"
            type="search"
            className="campo-entrada"
            value={busca}
            onChange={(event) => setBusca(event.target.value)}
            placeholder="Ex.: menor caminho"
          />
        </label>
      </div>

      {secoes.length === 0 ? (
        <section className="trilhas-vazio">
          <h2>Nenhum algoritmo neste filtro</h2>
          <p>
            Tente uma palavra mais curta, como "busca" ou "grafo", ou limpe o
            filtro.
          </p>
          <button type="button" className="botao-primario" onClick={limpar}>
            Limpar filtro
          </button>
        </section>
      ) : null}

      {secoes.map(({ track, itens }) => (
        <section key={track.id} className="trilha-secao">
          <div className="trilha-secao-info">
            <h2>{track.nome}</h2>
            <p>{track.pergunta}</p>
            <Link href={`/trilhas/${track.id}`}>Ver a trilha</Link>
          </div>
          <div className="trilha-cards">
            {itens.map((entry) => (
              <Link
                key={entry.slug}
                href={`/aula/${entry.slug}`}
                className="trilha-card"
              >
                <Capa slug={entry.slug} />
                <strong>{entry.nome}</strong>
                <span className="trilha-card-texto">{entry.texto}</span>
                <span className="trilha-card-meta">
                  {entry.custo ? (
                    <>
                      <span className="mono">{entry.custo}</span>
                      <span>no pior caso</span>
                    </>
                  ) : null}
                  {entry.status === "em-construcao" ? (
                    <span className="etiqueta-construcao">em construção</span>
                  ) : null}
                </span>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}