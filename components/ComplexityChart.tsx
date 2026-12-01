"use client";

import React from "react";
import type { BenchmarkSeries } from "../lib/types";

const SERIES_COLORS = [
  "#38bdf8",
  "#34d399",
  "#fbbf24",
  "#fb7185",
  "#a78bfa",
] as const;

export function ComplexityChart({
  series,
  activeSlug,
  categoryLabel,
}: {
  readonly series: readonly BenchmarkSeries[];
  readonly activeSlug?: string;
  readonly categoryLabel: string;
}): React.ReactNode {
  if (series.length === 0) {
    return null;
  }

  const allPoints = series.flatMap((s) => s.points);
  const allSizes = Array.from(new Set(allPoints.map((p) => p.size))).sort(
    (a, b) => a - b
  );
  const minSize = allSizes[0] ?? 1;
  const maxSize = allSizes[allSizes.length - 1] ?? 10;
  const maxOps = Math.max(1, ...allPoints.map((p) => p.operations));

  const padLeft = 66;
  const padRight = 44;
  const padTop = 20;
  const padBottom = 38;
  const width = 520;
  const height = 250;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const toX = (size: number): number => {
    if (maxSize === minSize) return padLeft + plotW / 2;
    return padLeft + ((size - minSize) / (maxSize - minSize)) * plotW;
  };

  const minLabelGap = 64;
  const lastSize = allSizes[allSizes.length - 1];
  const lastX = lastSize !== undefined ? toX(lastSize) : 0;
  const visibleSizes: number[] = [];
  let prevLabelX = -Infinity;
  for (let i = 0; i < allSizes.length; i++) {
    const sz = allSizes[i];
    if (sz === undefined) continue;
    const x = toX(sz);
    const isFirst = i === 0;
    const isLast = i === allSizes.length - 1;
    if (
      isFirst ||
      isLast ||
      (x - prevLabelX >= minLabelGap && lastX - x >= minLabelGap)
    ) {
      visibleSizes.push(sz);
      prevLabelX = x;
    }
  }

  const toY = (ops: number): number => {
    return padTop + plotH - (ops / maxOps) * plotH;
  };

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(maxOps * t));

  return (
    <section
      className="card"
      style={{ marginTop: 20 }}
      aria-label="Gráfico de operações por tamanho de entrada"
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
          flexWrap: "wrap",
          gap: 8,
          marginBottom: 12,
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: "1.15rem" }}>
            Operações por Tamanho de Entrada ({categoryLabel})
          </h2>
          <p
            style={{
              margin: "4px 0 0",
              fontSize: "0.86rem",
              color: "var(--text-muted)",
            }}
          >
            Medição real executando cada módulo sobre entradas determinísticas crescentes (N).
          </p>
        </div>
      </div>

      <div
        style={{
          background: "#080d1a",
          borderRadius: "var(--radius-md)",
          border: "1px solid var(--border-subtle)",
          padding: 12,
        }}
      >
        <svg
          viewBox={`0 0 ${width} ${height}`}
          style={{ width: "100%", height: "auto", display: "block" }}
          role="img"
          aria-label={`Curvas de crescimento de operações em ${categoryLabel}`}
        >
          {yTicks.map((tick, idx) => {
            const y = toY(tick);
            return (
              <g key={`ytick-${idx}`}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#1e293b"
                  strokeDasharray="4 4"
                />
                <text
                  x={padLeft - 8}
                  y={y}
                  textAnchor="end"
                  dominantBaseline="central"
                  fill="#cbd5e1"
                  fontSize="20"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {visibleSizes.map((sz) => {
            const x = toX(sz);
            return (
              <text
                key={`xtick-${sz}`}
                x={x}
                y={height - 10}
                textAnchor="middle"
                fill="#cbd5e1"
                fontSize="20"
              >
                N={sz}
              </text>
            );
          })}

          {series.map((s, idx) => {
            const color =
              SERIES_COLORS[idx % SERIES_COLORS.length] ?? "#38bdf8";
            const isHighlighted =
              activeSlug === undefined || s.slug === activeSlug;
            const pathD = s.points
              .map(
                (pt, i) =>
                  `${i === 0 ? "M" : "L"} ${toX(pt.size).toFixed(1)} ${toY(pt.operations).toFixed(1)}`
              )
              .join(" ");

            return (
              <g
                key={s.slug}
                style={{ opacity: isHighlighted ? 1 : 0.48 }}
              >
                <path
                  d={pathD}
                  fill="none"
                  stroke={color}
                  strokeWidth={s.slug === activeSlug ? 3.5 : 2.2}
                />
                {s.points.map((pt) => (
                  <circle
                    key={`${s.slug}-${pt.size}`}
                    cx={toX(pt.size)}
                    cy={toY(pt.operations)}
                    r={s.slug === activeSlug ? 4.5 : 3.2}
                    fill={color}
                  >
                    <title>
                      {`${s.name} (N=${pt.size}): ${pt.operations} operações`}
                    </title>
                  </circle>
                ))}
              </g>
            );
          })}
        </svg>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 14,
            marginTop: 10,
            fontSize: "0.82rem",
          }}
        >
          {series.map((s, idx) => {
            const color =
              SERIES_COLORS[idx % SERIES_COLORS.length] ?? "#38bdf8";
            return (
              <span
                key={s.slug}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  fontWeight: s.slug === activeSlug ? 700 : 500,
                }}
              >
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: "50%",
                    background: color,
                    display: "inline-block",
                  }}
                />
                {s.name} ({s.complexityWorst})
              </span>
            );
          })}
        </div>
      </div>

      <div className="dp-scroll" style={{ marginTop: 12 }}>
        <table
          className="dp-table"
          aria-label="Tabela numérica de operações por entrada"
        >
          <thead>
            <tr>
              <th>Algoritmo</th>
              <th>Pior Caso</th>
              {allSizes.map((sz) => (
                <th key={`col-${sz}`}>N={sz}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {series.map((s) => {
              const bySize = new Map(
                s.points.map((pt) => [pt.size, pt.operations])
              );
              return (
                <tr key={`row-${s.slug}`}>
                  <th style={{ textAlign: "left" }}>{s.name}</th>
                  <td>{s.complexityWorst}</td>
                  {allSizes.map((sz) => (
                    <td key={`${s.slug}-${sz}`}>
                      {bySize.get(sz) ?? "—"}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
