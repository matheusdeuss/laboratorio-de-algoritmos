"use client";

import React from "react";
import type {
  BarState,
  BarsVisualState,
  DpCellState,
  DpTableVisualState,
  GraphEdgeState,
  GraphNodeState,
  GraphVisualState,
  SearchCellState,
  SearchVisualState,
  VisualState,
} from "../lib/types";

const BAR_COLORS: Readonly<Record<BarState, string>> = {
  default: "#3b82f6",
  comparing: "#fbbf24",
  swapping: "#fb7185",
  pivot: "#a855f7",
  subarray: "#38bdf8",
  sorted: "#34d399",
};

function renderBars(visual: BarsVisualState): React.ReactNode {
  if (visual.values.length === 0) {
    return (
      <div
        className="bars-stage"
        style={{ alignItems: "center", color: "var(--text-muted)" }}
      >
        Vetor vazio (0 elementos) — nenhuma operação necessária.
      </div>
    );
  }

  const minVal = Math.min(...visual.values);
  const maxVal = Math.max(...visual.values);
  const span = maxVal - minVal;

  return (
    <div>
      <div className="bars-stage" aria-label="Visualização de barras do vetor">
        {visual.values.map((val, idx) => {
          const state = visual.states[idx] ?? "default";
          const ratio = span === 0 ? 0.6 : (val - minVal) / span;
          const heightPct = Math.round(18 + ratio * 74);
          const inRange =
            visual.range === undefined ||
            (idx >= visual.range.left && idx <= visual.range.right);

          return (
            <div
              key={idx}
              className="bar-column"
              style={{ opacity: inRange ? 1 : 0.42 }}
            >
              <span
                style={{
                  fontSize: visual.values.length > 20 ? "0.66rem" : "0.75rem",
                  color: "var(--text-secondary)",
                  marginBottom: 4,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {val}
              </span>
              <div
                className="bar-rect"
                style={{
                  height: `${heightPct}%`,
                  backgroundColor: BAR_COLORS[state],
                }}
                title={`índice ${idx}: valor ${val} (${state})`}
              />
              <span
                style={{
                  fontSize: "0.68rem",
                  color: "var(--text-muted)",
                  marginTop: 4,
                }}
              >
                {idx}
              </span>
            </div>
          );
        })}
      </div>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 12,
          marginTop: 10,
          fontSize: "0.78rem",
          color: "var(--text-muted)",
        }}
      >
        <span>
          <strong style={{ color: BAR_COLORS.comparing }}>●</strong> Comparando
        </span>
        <span>
          <strong style={{ color: BAR_COLORS.swapping }}>●</strong> Trocando / Escrevendo
        </span>
        <span>
          <strong style={{ color: BAR_COLORS.pivot }}>●</strong> Pivô
        </span>
        <span>
          <strong style={{ color: BAR_COLORS.sorted }}>●</strong> Ordenado
        </span>
      </div>
    </div>
  );
}

const SEARCH_BG: Readonly<Record<SearchCellState, string>> = {
  default: "#162038",
  window: "rgba(56, 189, 248, 0.16)",
  checking: "rgba(251, 191, 36, 0.25)",
  eliminated: "rgba(15, 22, 41, 0.45)",
  found: "rgba(52, 211, 153, 0.28)",
};

const SEARCH_BORDER: Readonly<Record<SearchCellState, string>> = {
  default: "#253456",
  window: "#38bdf8",
  checking: "#fbbf24",
  eliminated: "#1e293b",
  found: "#34d399",
};

function renderSearch(visual: SearchVisualState): React.ReactNode {
  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 8,
          marginBottom: 10,
        }}
      >
        <span className="badge badge-cyan">Alvo procurado: {visual.target}</span>
        {visual.sortedNote ? (
          <span className="badge badge-amber">{visual.sortedNote}</span>
        ) : null}
      </div>

      {visual.values.length === 0 ? (
        <div className="search-grid" style={{ color: "var(--text-muted)" }}>
          Vetor vazio — alvo {visual.target} não encontrado.
        </div>
      ) : (
        <div className="search-grid" aria-label="Células de busca no vetor">
          {visual.values.map((val, idx) => {
            const state = visual.states[idx] ?? "default";
            const cellPointers = visual.pointers.filter((p) => p.index === idx);
            return (
              <div
                key={idx}
                className="search-cell"
                style={{
                  background: SEARCH_BG[state],
                  borderColor: SEARCH_BORDER[state],
                  opacity: state === "eliminated" ? 0.38 : 1,
                  transform: state === "checking" || state === "found" ? "scale(1.06)" : "none",
                }}
              >
                <span style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>
                  [{idx}]
                </span>
                <strong style={{ fontSize: "1.05rem", margin: "2px 0" }}>
                  {val}
                </strong>
                <div style={{ minHeight: 18, display: "flex", gap: 3 }}>
                  {cellPointers.map((p) => (
                    <span
                      key={p.label}
                      style={{
                        fontSize: "0.66rem",
                        padding: "1px 5px",
                        borderRadius: 4,
                        background: "#38bdf8",
                        color: "#070b14",
                        fontWeight: 700,
                      }}
                    >
                      {p.label}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

const NODE_FILL: Readonly<Record<GraphNodeState, string>> = {
  unvisited: "#162038",
  start: "#0284c7",
  target: "#7c3aed",
  frontier: "#d97706",
  current: "#eab308",
  visited: "#334155",
  path: "#10b981",
};

const EDGE_STROKE: Readonly<Record<GraphEdgeState, string>> = {
  default: "#334155",
  active: "#fbbf24",
  relaxed: "#38bdf8",
  tree: "#64748b",
  path: "#34d399",
};

function lookupEdgeState(
  edgeStates: Readonly<Record<string, GraphEdgeState>>,
  from: string,
  to: string,
  directed: boolean
): GraphEdgeState {
  const forward = edgeStates[`${from}->${to}`];
  if (forward) return forward;
  if (!directed) {
    const reverse = edgeStates[`${to}->${from}`];
    if (reverse) return reverse;
  }
  return "default";
}

function renderGraph(visual: GraphVisualState): React.ReactNode {
  const nodeMap = new Map(visual.nodes.map((n) => [n.id, n]));

  return (
    <div>
      <div
        style={{
          background: "#080d1a",
          borderRadius: "var(--radius-md)",
          border: "1px solid var(--border-subtle)",
          padding: 8,
        }}
      >
        <svg
          viewBox="0 0 600 320"
          style={{ width: "100%", height: "auto", display: "block" }}
          role="img"
          aria-label="Grafo interativo do algoritmo"
        >
          <defs>
            <marker
              id="arrow-default"
              viewBox="0 0 10 10"
              refX="22"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#64748b" />
            </marker>
          </defs>

          {visual.edges.map((edge, idx) => {
            const u = nodeMap.get(edge.from);
            const v = nodeMap.get(edge.to);
            if (!u || !v) return null;
            const x1 = (u.x / 100) * 540 + 30;
            const y1 = (u.y / 100) * 260 + 30;
            const x2 = (v.x / 100) * 540 + 30;
            const y2 = (v.y / 100) * 260 + 30;
            const mx = (x1 + x2) / 2;
            const my = (y1 + y2) / 2;
            const state = lookupEdgeState(
              visual.edgeStates,
              edge.from,
              edge.to,
              visual.directed
            );
            const strokeWidth = state === "path" || state === "active" ? 4 : 2;

            return (
              <g key={`${edge.from}-${edge.to}-${idx}`}>
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={EDGE_STROKE[state]}
                  strokeWidth={strokeWidth}
                  markerEnd={visual.directed ? "url(#arrow-default)" : undefined}
                />
                {visual.weighted ? (
                  <g transform={`translate(${mx}, ${my})`}>
                    <rect
                      x={-13}
                      y={-10}
                      width={26}
                      height={20}
                      rx={5}
                      fill="#0f1629"
                      stroke="#334155"
                    />
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill="#e2e8f0"
                      fontSize="11"
                      fontWeight="700"
                    >
                      {edge.weight}
                    </text>
                  </g>
                ) : null}
              </g>
            );
          })}

          {visual.nodes.map((node) => {
            const cx = (node.x / 100) * 540 + 30;
            const cy = (node.y / 100) * 260 + 30;
            const state = visual.nodeStates[node.id] ?? "unvisited";
            const dist = visual.distances[node.id];
            const distText =
              dist === undefined ? "" : dist === null ? "∞" : String(dist);

            return (
              <g key={node.id} transform={`translate(${cx}, ${cy})`}>
                <circle
                  r={21}
                  fill={NODE_FILL[state]}
                  stroke={state === "current" || state === "path" ? "#ffffff" : "#64748b"}
                  strokeWidth={state === "current" || state === "path" ? 3 : 1.6}
                />
                <text
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="#ffffff"
                  fontWeight="700"
                  fontSize="13"
                >
                  {node.label}
                </text>
                {distText !== "" ? (
                  <text
                    y={33}
                    textAnchor="middle"
                    fill="#94a3b8"
                    fontSize="11"
                    fontWeight="600"
                  >
                    d={distText}
                  </text>
                ) : null}
              </g>
            );
          })}
        </svg>
      </div>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 10,
          marginTop: 10,
          fontSize: "0.83rem",
        }}
      >
        <span className="badge">
          {visual.frontierLabel}:{" "}
          <strong style={{ marginLeft: 4 }}>
            {visual.frontier.length > 0 ? visual.frontier.join(" → ") : "vazia"}
          </strong>
        </span>
        {visual.path.length > 0 ? (
          <span className="badge badge-emerald">
            Caminho: {visual.path.join(" → ")}
          </span>
        ) : null}
      </div>
    </div>
  );
}

const DP_BG: Readonly<Record<DpCellState, string>> = {
  empty: "transparent",
  computed: "rgba(30, 41, 59, 0.7)",
  dependency: "rgba(251, 191, 36, 0.24)",
  computing: "rgba(56, 189, 248, 0.3)",
  optimal: "rgba(52, 211, 153, 0.28)",
};

function renderDpTable(visual: DpTableVisualState): React.ReactNode {
  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 8,
          marginBottom: 10,
        }}
      >
        <span style={{ fontWeight: 600, fontSize: "0.9rem" }}>
          {visual.title}
        </span>
        {visual.summaryBadge ? (
          <span className="badge badge-emerald">{visual.summaryBadge}</span>
        ) : null}
      </div>
      <div className="dp-scroll">
        <table className="dp-table" aria-label={visual.title}>
          <thead>
            <tr>
              <th>#</th>
              {visual.colHeaders.map((col, idx) => (
                <th key={`${col}-${idx}`}>{col}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visual.cells.map((row, rIdx) => (
              <tr key={`row-${rIdx}`}>
                <th>{visual.rowHeaders[rIdx] ?? rIdx}</th>
                {row.map((cell, cIdx) => (
                  <td
                    key={`cell-${rIdx}-${cIdx}`}
                    style={{
                      background: DP_BG[cell.state],
                      fontWeight:
                        cell.state === "computing" || cell.state === "optimal"
                          ? 700
                          : 400,
                      color:
                        cell.state === "empty"
                          ? "var(--text-muted)"
                          : "var(--text-primary)",
                    }}
                  >
                    {cell.value}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function VisualizerCanvas({
  visual,
}: {
  readonly visual: VisualState;
}): React.ReactNode {
  switch (visual.kind) {
    case "bars":
      return renderBars(visual);
    case "search":
      return renderSearch(visual);
    case "graph":
      return renderGraph(visual);
    case "dp-table":
      return renderDpTable(visual);
    default: {
      const _exhaustive: never = visual;
      return _exhaustive;
    }
  }
}
