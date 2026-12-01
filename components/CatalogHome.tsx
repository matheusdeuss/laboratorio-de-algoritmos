"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { getCatalog } from "../lib/registry";
import { computeBenchmarkSeries } from "../lib/runner";
import { CATEGORY_LABELS } from "../lib/types";
import type { AlgorithmCategory } from "../lib/types";
import { ComplexityChart } from "./ComplexityChart";
import { ArenaDuel } from "./ArenaDuel";

const CATEGORIES: readonly ("all" | AlgorithmCategory)[] = [
  "all",
  "sorting",
  "searching",
  "graphs",
  "dp",
];

export function CatalogHome(): React.ReactNode {
  const catalog = useMemo(() => getCatalog(), []);
  const [selectedCategory, setSelectedCategory] = useState<
    "all" | AlgorithmCategory
  >("all");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalog.modules.filter((m) => {
      const catOk =
        selectedCategory === "all" || m.category === selectedCategory;
      const textOk =
        q === "" ||
        m.name.toLowerCase().includes(q) ||
        m.summary.toLowerCase().includes(q) ||
        CATEGORY_LABELS[m.category].toLowerCase().includes(q);
      return catOk && textOk;
    });
  }, [catalog.modules, selectedCategory, query]);

  const chartCategory: AlgorithmCategory =
    selectedCategory === "all" ? "sorting" : selectedCategory;
  const chartModules = useMemo(
    () => catalog.modules.filter((m) => m.category === chartCategory),
    [catalog.modules, chartCategory]
  );
  const chartSeries = useMemo(
    () => computeBenchmarkSeries(chartModules),
    [chartModules]
  );

  return (
    <div style={{ paddingBottom: 48 }}>
      <section className="hero-section">
        <span className="badge badge-cyan" style={{ marginBottom: 10 }}>
          Next.js + TypeScript · {catalog.modules.length} algoritmos ativos
        </span>
        <h1 className="hero-title">Laboratório Interativo de Algoritmos</h1>
        <p className="hero-subtitle">
          Execute algoritmos passo a passo com pseudocódigo sincronizado,
          inspecione invariantes, compare curvas reais de operações por tamanho
          de entrada e explore cenários adversários com o Tutor Inteligente.
        </p>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 8,
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{ display: "flex", flexWrap: "wrap", gap: 8 }}
            role="tablist"
            aria-label="Filtrar por categoria"
          >
            {CATEGORIES.map((cat) => {
              const label =
                cat === "all" ? "Todos" : CATEGORY_LABELS[cat];
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === cat}
                  className="pill-btn"
                  data-active={selectedCategory === cat ? "true" : "false"}
                  onClick={() => setSelectedCategory(cat)}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <label style={{ flex: "0 1 260px", width: "100%" }}>
            <span
              style={{
                position: "absolute",
                width: 1,
                height: 1,
                overflow: "hidden",
                clip: "rect(0 0 0 0)",
              }}
            >
              Filtrar algoritmo por nome
            </span>
            <input
              type="search"
              className="input-field"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar algoritmo..."
            />
          </label>
        </div>
      </section>

      {catalog.errors.length > 0 ? (
        <div className="alert-warning" style={{ marginBottom: 16 }}>
          Alguns módulos com falha foram isolados automaticamente:{" "}
          {catalog.errors.join(" | ")}
        </div>
      ) : null}

      {filtered.length === 0 ? (
        <div className="card">
          <h2 style={{ marginTop: 0, fontSize: "1.15rem" }}>
            {catalog.modules.length === 0
              ? "Arquitetura base pronta — aguardando módulos de algoritmos"
              : "Nenhum algoritmo corresponde ao filtro"}
          </h2>
          <p style={{ color: "var(--text-secondary)", marginBottom: 0 }}>
            {catalog.modules.length === 0
              ? "O contrato comum, player passo a passo, gráfico de complexidade e Tutor de IA já estão ativos."
              : "Limpe a busca ou selecione outra categoria para visualizar os módulos disponíveis."}
          </p>
        </div>
      ) : (
        <div className="catalog-grid">
          {filtered.map((mod) => (
            <Link
              key={mod.slug}
              href={`/algoritmos/${mod.slug}`}
              className="algo-card"
            >
              <div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 8,
                    marginBottom: 8,
                  }}
                >
                  <span className="badge badge-cyan">
                    {CATEGORY_LABELS[mod.category]}
                  </span>
                  <span className="badge badge-amber">
                    {mod.complexity.worst}
                  </span>
                </div>
                <h2 style={{ margin: "0 0 6px", fontSize: "1.15rem" }}>
                  {mod.name}
                </h2>
                <p
                  style={{
                    margin: 0,
                    fontSize: "0.88rem",
                    color: "var(--text-secondary)",
                  }}
                >
                  {mod.summary}
                </p>
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  fontSize: "0.82rem",
                  color: "var(--accent-cyan)",
                  fontWeight: 600,
                }}
              >
                <span>Espaço: {mod.complexity.space}</span>
                <span>Abrir laboratório →</span>
              </div>
            </Link>
          ))}
        </div>
      )}

      {chartSeries.length > 0 ? (
        <ComplexityChart
          series={chartSeries}
          categoryLabel={CATEGORY_LABELS[chartCategory]}
        />
      ) : null}

      <ArenaDuel />
    </div>
  );
}
