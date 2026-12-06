import type {
  AlgorithmInput,
  AlgorithmStep,
  GraphEdge,
  GraphEdgeState,
  GraphNode,
  GraphNodeState,
  GraphVisualState,
  VariableScalar,
  VisualState,
} from "../types";

/** Acumula os passos de uma execução e conta comparações e escritas. */
export function createTracer() {
  const steps: AlgorithmStep[] = [];
  let comparisons = 0;
  let writes = 0;
  return {
    steps,
    compare(amount = 1): void {
      comparisons += amount;
    },
    write(amount = 1): void {
      writes += amount;
    },
    get comparisons(): number {
      return comparisons;
    },
    push(
      activeLine: number,
      narration: string,
      variables: Readonly<Record<string, VariableScalar>>,
      visual: VisualState
    ): void {
      steps.push({
        activeLine,
        narration,
        variables,
        metrics: { comparisons, writes, totalOperations: comparisons + writes },
        visual,
      });
    },
  };
}

/** Deterministic stable merge sort so operation counts do not vary across JS engines. */
export function stableSort<T>(
  items: readonly T[],
  compare: (a: T, b: T) => number
): T[] {
  if (items.length <= 1) return [...items];
  const mid = Math.floor(items.length / 2);
  const left = stableSort(items.slice(0, mid), compare);
  const right = stableSort(items.slice(mid), compare);
  const result: T[] = [];
  let i = 0;
  let j = 0;
  while (i < left.length && j < right.length) {
    const a = left[i];
    const b = right[j];
    if (a === undefined || b === undefined) break;
    if (compare(a, b) <= 0) {
      result.push(a);
      i += 1;
    } else {
      result.push(b);
      j += 1;
    }
  }
  while (i < left.length) {
    const a = left[i];
    if (a !== undefined) result.push(a);
    i += 1;
  }
  while (j < right.length) {
    const b = right[j];
    if (b !== undefined) result.push(b);
    j += 1;
  }
  return result;
}

export type GraphInput = Extract<AlgorithmInput, { kind: "graph" }>;

export function expectInput<K extends AlgorithmInput["kind"]>(
  input: AlgorithmInput,
  kind: K
): Extract<AlgorithmInput, { kind: K }> {
  if (input.kind !== kind) {
    throw new Error(`Entrada inválida: esperado "${kind}", recebido "${input.kind}".`);
  }
  return input as Extract<AlgorithmInput, { kind: K }>;
}

export function edgeKey(from: string, to: string): string {
  return `${from}->${to}`;
}

export function edgeName(edge: GraphEdge, directed = false): string {
  return `${edge.from}${directed ? "→" : "–"}${edge.to}`;
}

export interface Neighbor {
  readonly id: string;
  readonly weight: number;
  readonly edge: GraphEdge;
}

/** Lista de adjacência na ordem dos vértices; ignora arestas com ponta desconhecida. */
export function adjacency(input: GraphInput): ReadonlyMap<string, readonly Neighbor[]> {
  const order = new Map(input.nodes.map((node, index) => [node.id, index]));
  const lists = new Map<string, Neighbor[]>(input.nodes.map((node) => [node.id, []]));
  for (const edge of input.edges) {
    if (!order.has(edge.from) || !order.has(edge.to)) continue;
    lists.get(edge.from)?.push({ id: edge.to, weight: edge.weight, edge });
    if (!input.directed) {
      lists.get(edge.to)?.push({ id: edge.from, weight: edge.weight, edge });
    }
  }
  for (const list of lists.values()) {
    list.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  }
  return lists;
}

export function graphVisual(
  input: GraphInput,
  parts: Partial<
    Omit<GraphVisualState, "kind" | "nodes" | "edges" | "nodeStates" | "edgeStates">
  > & {
    readonly nodeStates?: Readonly<Record<string, GraphNodeState>>;
    readonly edgeStates?: Readonly<Record<string, GraphEdgeState>>;
  } = {}
): GraphVisualState {
  return {
    kind: "graph",
    nodes: input.nodes,
    edges: input.edges,
    directed: input.directed,
    weighted: input.weighted,
    distances: {},
    frontier: [],
    frontierLabel: "",
    path: [],
    ...parts,
    nodeStates: { ...parts.nodeStates },
    edgeStates: { ...parts.edgeStates },
  };
}

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export function vertexName(index: number): string {
  return index < LETTERS.length ? (LETTERS[index] ?? "?") : `V${index + 1}`;
}

export function circleNodes(ids: readonly string[]): readonly GraphNode[] {
  return ids.map((id, index) => {
    const angle = Math.PI + (index / Math.max(1, ids.length)) * Math.PI * 2;
    return {
      id,
      label: id,
      x: Math.round(50 + Math.cos(angle) * 38),
      y: Math.round(48 + Math.sin(angle) * 38),
    };
  });
}

/** Gerador determinístico, para que o gráfico de custo seja igual em toda visita. */
export function seeded(seed: number): (limit: number) => number {
  let state = seed % 2147483647 || 1;
  return (limit) => {
    state = (state * 48271) % 2147483647;
    return state % Math.max(1, limit);
  };
}

export function benchmarkGraph(
  size: number,
  options: { readonly directed: boolean; readonly acyclic?: boolean }
): GraphInput {
  const n = Math.max(2, Math.min(14, Math.trunc(size)));
  const ids = Array.from({ length: n }, (_, index) => vertexName(index));
  const random = seeded(n * 97);
  const edges: GraphEdge[] = [];
  for (let i = 1; i < n; i += 1) {
    edges.push({ from: ids[i - 1] ?? "A", to: ids[i] ?? "A", weight: 1 + random(9) });
  }
  for (let i = 0; i + 2 < n; i += 1) {
    const j = i + 2 + random(n - i - 2);
    edges.push({ from: ids[i] ?? "A", to: ids[j] ?? "A", weight: 1 + random(9) });
  }
  return {
    kind: "graph",
    nodes: circleNodes(ids),
    edges,
    directed: options.directed,
    weighted: true,
    startNode: ids[0] ?? "A",
    targetNode: ids[n - 1] ?? "A",
  };
}

/** Atalho para escrever presets: "A-B:4 B-C:2" com posições dadas por vértice. */
export function presetGraph(
  positions: Readonly<Record<string, readonly [number, number]>>,
  edges: string,
  options: {
    readonly directed?: boolean;
    readonly weighted?: boolean;
    readonly start?: string;
    readonly target?: string;
  } = {}
): GraphInput {
  const nodes = Object.entries(positions).map(([id, [x, y]]) => ({ id, label: id, x, y }));
  return {
    kind: "graph",
    nodes,
    edges: edges
      .split(/\s+/)
      .filter(Boolean)
      .map((token) => {
        const [pair = "", weight] = token.split(":");
        const [from = "", to = ""] = pair.split(/[->]/);
        return { from, to, weight: weight === undefined ? 1 : Number(weight) };
      }),
    directed: options.directed ?? false,
    weighted: options.weighted ?? false,
    startNode: options.start ?? nodes[0]?.id ?? "",
    targetNode: options.target ?? nodes[nodes.length - 1]?.id ?? "",
  };
}
