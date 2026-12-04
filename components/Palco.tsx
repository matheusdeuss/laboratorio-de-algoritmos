import React from "react";
import type {
  BarState,
  DpCellState,
  GraphEdgeState,
  GraphNodeState,
  GraphVisualState,
  SearchCellState,
  VisualLegendColor,
  VisualLegendItem,
  VisualState,
} from "../lib/types";

const DARK = {
  fg: "#FFFFFF",
  fraco: "#C9D1E8",
  base: "#5F6E9C",
  cel: "#2A3861",
  celFg: "#FFFFFF",
  aresta: "#5F6E9C",
  chip: "#10182F",
  am: "#FFCB52",
  ro: "#FF8DBB",
  li: "#C9A6FF",
  ce: "#8CCBFF",
  ve: "#86DDB0",
  la: "#FFAE7A",
  ci: "#9AA6C8",
  borda: "#C9D1E8",
  computed: "#4A5A8C",
  covered: "#4B3F75",
} as const;

const LIGHT = {
  fg: "#10182F",
  fraco: "#47506B",
  base: "#AEB9D4",
  cel: "#E6EAF4",
  celFg: "#10182F",
  aresta: "#AEB9D4",
  chip: "#FFFFFF",
  am: "#FFB81F",
  ro: "#F0588F",
  li: "#A97BF5",
  ce: "#5AB0F5",
  ve: "#35B57E",
  la: "#FF9557",
  ci: "#8D9ABD",
  borda: "#47506B",
  computed: "#CBD4E8",
  covered: "#E3D7FB",
} as const;

type Palette = typeof DARK | typeof LIGHT;

const LEGEND_COLORS: Readonly<Record<VisualLegendColor, keyof Palette>> = {
  amarelo: "am",
  rosa: "ro",
  lilas: "li",
  azul: "ce",
  verde: "ve",
  laranja: "la",
  cinza: "ci",
};

function Legend({
  items,
  palette,
}: {
  readonly items: readonly { readonly cor: string; readonly texto: string }[];
  readonly palette: Palette;
}): React.ReactNode {
  return (
    <div className="palco-legenda" style={{ color: palette.fraco }}>
      {items.map((item, index) => (
        <span key={`${item.texto}-${index}`}>
          <span
            aria-hidden="true"
            style={{
              background:
                item.cor in LEGEND_COLORS
                  ? palette[LEGEND_COLORS[item.cor as VisualLegendColor]]
                  : item.cor,
            }}
          />
          {item.texto}
        </span>
      ))}
    </div>
  );
}

function resolveLegend(
  custom: readonly VisualLegendItem[] | undefined,
  fallback: readonly { readonly cor: string; readonly texto: string }[],
  palette: Palette
): readonly { readonly cor: string; readonly texto: string }[] {
  if (!custom) return fallback;
  return custom.map((item) => ({
    cor: palette[LEGEND_COLORS[item.cor]],
    texto: item.texto,
  }));
}

function Bars({
  visual,
  palette,
}: {
  readonly visual: Extract<VisualState, { kind: "bars" }>;
  readonly palette: Palette;
}): React.ReactNode {
  const colors: Readonly<Record<BarState, string>> = {
    default: palette.base,
    comparing: palette.am,
    swapping: palette.ro,
    pivot: palette.li,
    subarray: palette.ce,
    sorted: palette.ve,
  };
  const n = visual.values.length;
  const lo = n > 0 ? Math.min(...visual.values) : 0;
  const hi = n > 0 ? Math.max(...visual.values) : 0;
  const f = `clamp(11px, min(5.4cqh, ${44 / Math.max(1, n)}cqw), 48px)`;
  const fi = `clamp(11px, min(4cqh, ${36 / Math.max(1, n)}cqw), 34px)`;
  const fallback = [
    { cor: palette.am, texto: "comparando" },
    { cor: palette.ro, texto: "trocando ou escrevendo" },
    { cor: palette.li, texto: "pivô" },
    { cor: palette.ce, texto: "trecho atual" },
    { cor: palette.ve, texto: "no lugar final" },
  ];

  return (
    <>
      {n === 0 ? (
        <div className="palco-info">
          <span>
            Vetor vazio: <strong>nada a ordenar</strong>
          </span>
        </div>
      ) : null}
      <div className="palco-barras">
        {visual.values.map((value, index) => {
          const state = visual.states[index] ?? "default";
          const ratio = hi === lo ? 0.6 : (value - lo) / (hi - lo);
          const inside =
            !visual.range ||
            (index >= visual.range.left && index <= visual.range.right);
          return (
            <div
              className="palco-barra"
              key={`${index}-${value}`}
              style={{ opacity: inside ? 1 : 0.55, maxWidth: "9cqw" }}
            >
              <span style={{ fontSize: f, fontWeight: 600 }}>{value}</span>
              <div
                style={{
                  width: "100%",
                  height: `${6 + ratio * 58}cqh`,
                  background: colors[state],
                  borderRadius: "1cqh 1cqh 0 0",
                }}
              />
              <span style={{ fontSize: fi, color: palette.fraco }}>
                {index}
              </span>
            </div>
          );
        })}
      </div>
      <Legend
        items={resolveLegend(visual.legend, fallback, palette)}
        palette={palette}
      />
    </>
  );
}

function Search({
  visual,
  palette,
}: {
  readonly visual: Extract<VisualState, { kind: "search" }>;
  readonly palette: Palette;
}): React.ReactNode {
  const ink = "#10182F";
  const n = visual.values.length;
  const f = `clamp(12px, min(9cqh, ${38 / Math.max(1, n)}cqw), 64px)`;
  const fi = `clamp(11px, min(4.4cqh, ${22 / Math.max(1, n)}cqw), 32px)`;
  const states: Readonly<
    Record<
      SearchCellState,
      readonly [string, string, string, number]
    >
  > = {
    default: [palette.cel, palette.celFg, palette.cel, 1],
    window: [palette.ce, ink, palette.ce, 1],
    checking: [palette.am, ink, palette.fg, 1],
    eliminated: [palette.cel, palette.celFg, palette.cel, 0.4],
    found: [palette.ve, ink, palette.fg, 1],
  };
  const fallback = [
    { cor: palette.am, texto: "olhando agora" },
    { cor: palette.ce, texto: "ainda possível" },
    { cor: palette.cel, texto: "sem olhar ou descartado" },
    { cor: palette.ve, texto: "encontrado" },
  ];

  return (
    <>
      <div className="palco-info">
        <span>
          Alvo: <strong>{visual.target}</strong>
        </span>
        {visual.sortedNote ? <span>{visual.sortedNote}</span> : null}
      </div>
      <div className="palco-busca">
        {visual.values.map((value, index) => {
          const state = states[visual.states[index] ?? "default"];
          const pointers = visual.pointers
            .filter((pointer) => pointer.index === index)
            .map((pointer) => pointer.label)
            .join(" ");
          return (
            <div
              className="palco-celula"
              key={`${index}-${value}`}
              style={{ maxWidth: "12cqw" }}
            >
              <span style={{ fontSize: fi, color: palette.fraco }}>
                {index}
              </span>
              <div
                style={{
                  width: "100%",
                  height: `min(34cqh, ${90 / Math.max(1, n)}cqw)`,
                  border: `0.5cqh solid ${state[2]}`,
                  borderRadius: "2cqh",
                  background: state[0],
                  color: state[1],
                  opacity: state[3],
                  fontSize: f,
                }}
              >
                {value}
              </div>
              <span
                style={{
                  height: "7cqh",
                  fontSize: fi,
                  fontWeight: 600,
                  whiteSpace: "nowrap",
                }}
              >
                {pointers}
              </span>
            </div>
          );
        })}
      </div>
      <Legend
        items={resolveLegend(visual.legend, fallback, palette)}
        palette={palette}
      />
    </>
  );
}

function edgeKey(from: string, to: string): string {
  return `${from}->${to}`;
}

function Graph({
  visual,
  palette,
}: {
  readonly visual: GraphVisualState;
  readonly palette: Palette;
}): React.ReactNode {
  const ink = "#10182F";
  const positions = new Map(
    visual.nodes.map((node) => [
      node.id,
      [node.x, node.y * 0.88 + 3] as const,
    ])
  );
  const edgeColors: Readonly<Record<GraphEdgeState, string>> = {
    default: palette.aresta,
    tree: palette.ci,
    relaxed: palette.ce,
    active: palette.am,
    path: palette.ve,
    saturated: palette.ro,
    residual: palette.li,
  };
  const edgeWidths: Readonly<Record<GraphEdgeState, number>> = {
    default: 3,
    tree: 4,
    relaxed: 5,
    active: 6,
    path: 7,
    saturated: 6,
    residual: 3,
  };
  const nodeColors: Readonly<
    Record<GraphNodeState, readonly [string, string]>
  > = {
    unvisited: [palette.cel, palette.celFg],
    start: [palette.ce, ink],
    target: [palette.li, ink],
    frontier: [palette.la, ink],
    current: [palette.am, ink],
    visited: [palette.ci, ink],
    path: [palette.ve, ink],
  };
  const paletteCores = [
    palette.am,
    palette.ce,
    palette.ve,
    palette.ro,
    palette.li,
    palette.la,
  ];
  const nodeInfo: Readonly<
    Record<GraphNodeState, readonly [string, string]>
  > = nodeColors;
  const fallback = [
    { cor: palette.ce, texto: "origem" },
    { cor: palette.am, texto: "atual" },
    { cor: palette.la, texto: "esperando" },
    { cor: palette.ci, texto: "visitado" },
    { cor: palette.li, texto: "destino" },
    { cor: palette.ve, texto: "caminho" },
  ];
  const info: { k: string; v: string }[] = [];
  if (visual.frontierLabel) {
    info.push({
      k: `${visual.frontierLabel}:`,
      v: visual.frontier.length ? visual.frontier.join(", ") : "vazia",
    });
  }
  if (visual.path.length) {
    info.push({ k: "Caminho:", v: visual.path.join(" → ") });
  }
  if (visual.summaryBadge) info.push({ k: "", v: visual.summaryBadge });

  return (
    <>
      {info.length > 0 ? (
        <div className="palco-info">
          {info.map((item, index) => (
            <span key={`${item.k}-${index}`}>
              {item.k} <strong>{item.v}</strong>
            </span>
          ))}
        </div>
      ) : null}
      <div className="palco-grafo">
        {(visual.groups ?? []).map((group) => {
          const xs = group.ids
            .map((id) => positions.get(id)?.[0])
            .filter((x): x is number => x !== undefined);
          if (xs.length === 0) return null;
          const lo = Math.min(...xs);
          const hi = Math.max(...xs);
          return (
            <div
              key={group.label}
              style={{
                position: "absolute",
                left: `${lo - 13}%`,
                width: `${hi - lo + 26}%`,
                top: 0,
                bottom: 0,
                boxSizing: "border-box",
                border: `2px solid ${palette.base}`,
                borderRadius: "3cqh",
                textAlign: "center",
                fontWeight: 600,
                fontSize: "clamp(13px, 4cqh, 30px)",
                paddingTop: "1cqh",
              }}
            >
              {group.label}
            </div>
          );
        })}
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="palco-arestas"
        >
          {visual.edges.map((edge, index) => {
            const a = positions.get(edge.from);
            const b = positions.get(edge.to);
            if (!a || !b) return null;
            const key = edgeKey(edge.from, edge.to);
            const state =
              visual.edgeStates[key] ??
              (!visual.directed
                ? visual.edgeStates[edgeKey(edge.to, edge.from)]
                : undefined) ??
              "default";
            const dx = (b[0] - a[0]) * 1.8;
            const dy = b[1] - a[1];
            const length = Math.hypot(dx, dy) || 1;
            const nx = -dy / length / 1.8;
            const ny = dx / length;
            const curve =
              visual.directed &&
              visual.edges.some(
                (candidate) =>
                  candidate.from === edge.to && candidate.to === edge.from
              )
                ? 7
                : 0;
            const middle = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as const;
            const q = [
              middle[0] + nx * curve * 2,
              middle[1] + ny * curve * 2,
            ] as const;
            const path = `M${a[0]} ${a[1]}Q${q[0]} ${q[1]} ${b[0]} ${b[1]}`;
            const color = edgeColors[state];
            const labels: React.ReactNode[] = [];
            if (visual.directed) {
              const t = 0.7;
              const u = 1 - t;
              const at = (axis: 0 | 1): number =>
                u * u * (a[axis] ?? 0) +
                2 * t * u * (q[axis] ?? 0) +
                t * t * (b[axis] ?? 0);
              const tangent = (axis: 0 | 1): number =>
                u * ((q[axis] ?? 0) - (a[axis] ?? 0)) +
                t * ((b[axis] ?? 0) - (q[axis] ?? 0));
              const cx = at(0);
              const cy = at(1);
              const tx = tangent(0) * 1.8;
              const ty = tangent(1);
              const tm = Math.hypot(tx, ty) || 1;
              const ux = tx / tm;
              const uy = ty / tm;
              [1, -1].forEach((side) => {
                labels.push(
                  <path
                    key={`${key}-arrow-${side}`}
                    d={`M${cx} ${cy}L${cx + (-ux * 5 + side * -uy * 3.4) / 1.8} ${
                      cy - uy * 5 + side * ux * 3.4
                    }`}
                    style={{
                      fill: "none",
                      stroke: color,
                      strokeWidth: edgeWidths[state],
                      vectorEffect: "non-scaling-stroke",
                      strokeLinecap: "round",
                    }}
                  />
                );
              });
            }
            return (
              <g key={`${key}-${index}`}>
                <path
                  d={path}
                  style={{
                    fill: "none",
                    stroke: color,
                    strokeWidth: edgeWidths[state],
                    vectorEffect: "non-scaling-stroke",
                    strokeLinecap: "round",
                    strokeDasharray:
                      state === "residual" ? "8 8" : undefined,
                  }}
                />
                {labels}
              </g>
            );
          })}
        </svg>
        {visual.edges.map((edge, index) => {
          const a = positions.get(edge.from);
          const b = positions.get(edge.to);
          if (!a || !b) return null;
          const key = edgeKey(edge.from, edge.to);
          const dx = (b[0] - a[0]) * 1.8;
          const dy = b[1] - a[1];
          const length = Math.hypot(dx, dy) || 1;
          const nx = -dy / length / 1.8;
          const ny = dx / length;
          const curve =
            visual.directed &&
            visual.edges.some(
              (candidate) =>
                candidate.from === edge.to && candidate.to === edge.from
            )
              ? 7
              : 0;
          const cap = visual.capacities?.[key];
          const label =
            cap !== undefined
              ? `${visual.flows?.[key] ?? 0}/${cap}`
              : visual.weighted || edge.weight !== undefined
                ? String(edge.weight)
                : "";
          if (label === "") return null;
          return (
            <span
              key={`peso-${key}-${index}`}
              className="palco-peso"
              style={{
                left: `${(a[0] + b[0]) / 2 + nx * curve}%`,
                top: `${(a[1] + b[1]) / 2 + ny * curve}%`,
                background: palette.chip,
                color: palette.fg,
              }}
            >
              {label}
            </span>
          );
        })}
        {visual.nodes.map((node) => {
          const position = positions.get(node.id);
          if (!position) return null;
          const state = visual.nodeStates[node.id] ?? "unvisited";
          const colorIndex = visual.nodeColors?.[node.id];
          const base = nodeInfo[state] ?? nodeInfo.unvisited;
          const colors =
            colorIndex !== undefined && colorIndex !== null
              ? ([paletteCores[colorIndex % paletteCores.length] ?? palette.cel, ink] as const)
              : base;
          const strong = state === "current" || state === "path";
          return (
            <div
              key={node.id}
              className="palco-no"
              style={{
                left: `${position[0]}%`,
                top: `${position[1]}%`,
                border: `${strong ? "0.9cqh" : "0.35cqh"} solid ${
                  strong ? palette.fg : palette.borda
                }`,
                background: colors[0],
                color: colors[1],
              }}
            >
              {node.label}
            </div>
          );
        })}
        {visual.nodes.map((node) => {
          const position = positions.get(node.id);
          if (!position) return null;
          const colorIndex = visual.nodeColors?.[node.id];
          const label = visual.nodeLabels?.[node.id];
          const distance = visual.distances[node.id];
          const text =
            label !== undefined
              ? label
              : colorIndex !== undefined && colorIndex !== null
                ? `cor ${colorIndex + 1}`
                : distance === undefined
                  ? ""
                  : `d=${distance === null ? "∞" : distance}`;
          return (
            <span
              key={`dist-${node.id}`}
              className="palco-dist"
              style={{
                left: `${position[0]}%`,
                top: `calc(${position[1]}% + 7.4cqh)`,
              }}
            >
              {text}
            </span>
          );
        })}
      </div>
      <Legend
        items={resolveLegend(visual.legend, fallback, palette)}
        palette={palette}
      />
    </>
  );
}

function DpTable({
  visual,
  palette,
  dark,
}: {
  readonly visual: Extract<VisualState, { kind: "dp-table" }>;
  readonly palette: Palette;
  readonly dark: boolean;
}): React.ReactNode {
  const ink = "#10182F";
  const colors: Readonly<
    Record<DpCellState | "covered", readonly [string, string, number]>
  > = {
    empty: [palette.cel, palette.celFg, 400],
    computing: [palette.am, ink, 700],
    dependency: [palette.ce, ink, 700],
    computed: [palette.computed, dark ? palette.celFg : palette.fg, 600],
    optimal: [palette.ve, ink, 700],
    covered: [palette.covered, palette.celFg, 600],
  };
  const nl = visual.rowHeaders.length + 1;
  const nc = Math.max(1, visual.colHeaders.length);
  const h = `min(16cqh, ${70 / Math.max(1, nl)}cqh)`;
  const fs = `clamp(11px, min(${34 / Math.max(1, nl)}cqh, ${
    26 / nc
  }cqw, 5cqh), 40px)`;
  const largura = visual.rowHeaders.some((text) => text.length > 4)
    ? "17cqw"
    : "7cqw";
  const rows = [
    {
      header: "",
      cells: visual.colHeaders.map((text) => ({
        value: text as string | number,
        bg: "transparent",
        fg: palette.fraco,
        fw: 400,
      })),
    },
    ...visual.cells.map((row, rowIndex) => ({
      header: visual.rowHeaders[rowIndex] ?? String(rowIndex),
      cells: row.map((cell) => {
        const style = colors[cell.state] ?? colors.empty;
        return {
          value: cell.value,
          bg: style[0],
          fg: style[1],
          fw: style[2],
        };
      }),
    })),
  ];
  const fallback = [
    { cor: palette.am, texto: "calculando" },
    { cor: palette.ce, texto: "consultada" },
    { cor: palette.computed, texto: "pronta" },
    { cor: palette.ve, texto: "resposta" },
  ];

  return (
    <>
      {visual.summaryBadge ? (
        <div className="palco-info">
          <span>{visual.summaryBadge}</span>
        </div>
      ) : null}
      <div className="palco-tabela">
        {rows.map((row, rowIndex) => (
          <div
            key={`${row.header}-${rowIndex}`}
            style={{ display: "flex", gap: "0.8cqh", height: h }}
          >
            <span
              className="palco-linha-rotulo"
              style={{
                flex: `0 0 ${largura}`,
                fontSize: fs,
                color: palette.fraco,
              }}
            >
              {row.header}
            </span>
            {row.cells.map((cell, cellIndex) => (
              <span
                key={`${rowIndex}-${cellIndex}`}
                className="palco-dp-celula"
                style={{
                  background: cell.bg,
                  color: cell.fg,
                  fontSize: fs,
                  fontWeight: cell.fw,
                }}
              >
                {cell.value}
              </span>
            ))}
          </div>
        ))}
      </div>
      <Legend
        items={resolveLegend(visual.legend, fallback, palette)}
        palette={palette}
      />
    </>
  );
}

export function Palco({
  visual,
  tema = "escuro",
  alt = "400px",
  legenda = true,
  fundo,
}: {
  readonly visual: VisualState;
  readonly tema?: "escuro" | "claro";
  readonly alt?: string;
  readonly legenda?: boolean;
  readonly fundo?: string;
}): React.ReactNode {
  const dark = tema === "escuro";
  const palette: Palette = dark ? DARK : LIGHT;
  return (
    <div
      className={legenda ? "palco" : "palco sem-legenda"}
      style={{
        height: alt,
        background: fundo ?? "transparent",
        color: palette.fg,
      }}
    >
      <div className="palco-conteudo">
        {visual.kind === "bars" ? (
          <Bars visual={visual} palette={palette} />
        ) : null}
        {visual.kind === "search" ? (
          <Search visual={visual} palette={palette} />
        ) : null}
        {visual.kind === "graph" ? (
          <Graph visual={visual} palette={palette} />
        ) : null}
        {visual.kind === "duo" ? (
          <div className="palco-duplo">
            {visual.panels.map((panel) => (
              <section key={panel.title} aria-label={panel.title}>
                <h3>{panel.title}</h3>
                <Palco visual={panel.visual} tema={tema} alt="100%" legenda={false} />
              </section>
            ))}
          </div>
        ) : null}
        {visual.kind === "dp-table" ? (
          <DpTable visual={visual} palette={palette} dark={dark} />
        ) : null}
      </div>
    </div>
  );
}