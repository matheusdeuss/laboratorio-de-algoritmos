import type {
  AlgorithmInput,
  AlgorithmModule,
  AlgorithmPreset,
  AlgorithmRunOutput,
  AlgorithmStep,
  GraphEdge,
  GraphEdgeState,
  GraphNode,
  GraphNodeState,
  VariableScalar,
} from "../../types";

const FRONTIER_LABEL = "Fila de Prioridade";

const PSEUDOCODE: readonly string[] = [
  "inicializar dist[v] ← ∞, pai[v] ← nulo para todo vértice v",
  "dist[origem] ← 0; inserir(filaPrioridade, (origem, 0))",
  "enquanto filaPrioridade não estiver vazia faça",
  "  (u, d) ← extrairMinimo(filaPrioridade)",
  "  se u já foi fechado então continuar",
  "  fechar u; se u = destino então reconstruir caminho ótimo",
  "  para cada aresta (u, v) com peso w ≥ 0 faça",
  "    novaDist ← dist[u] + w",
  "    se novaDist < dist[v] então",
  "      dist[v] ← novaDist; pai[v] ← u; inserir(filaPrioridade, (v, novaDist))",
  "retornar destino inalcançável (custo ∞)",
];

const PRESETS: readonly [AlgorithmPreset, ...AlgorithmPreset[]] = [
  {
    id: "atalho-enganoso",
    label: "Atalho enganoso",
    description:
      "O caminho de 2 arestas (A → D → E) custa 18, enquanto a rota de 3 arestas (A → B → C → E) custa apenas 6.",
    input: {
      kind: "graph",
      directed: false,
      weighted: true,
      startNode: "A",
      targetNode: "E",
      nodes: [
        { id: "A", label: "A", x: 14, y: 50 },
        { id: "B", label: "B", x: 38, y: 20 },
        { id: "C", label: "C", x: 64, y: 20 },
        { id: "D", label: "D", x: 50, y: 78 },
        { id: "E", label: "E", x: 86, y: 50 },
      ],
      edges: [
        { from: "A", to: "D", weight: 9 },
        { from: "D", to: "E", weight: 9 },
        { from: "A", to: "B", weight: 2 },
        { from: "B", to: "C", weight: 2 },
        { from: "C", to: "E", weight: 2 },
        { from: "B", to: "D", weight: 4 },
      ],
    },
  },
  {
    id: "rede-logistica-digrafo",
    label: "Rede logística direcionada",
    description:
      "Dígrafo ponderado com ciclos e múltiplos relaxamentos sucessivos até consolidar o menor custo de A a F.",
    input: {
      kind: "graph",
      directed: true,
      weighted: true,
      startNode: "A",
      targetNode: "F",
      nodes: [
        { id: "A", label: "A", x: 12, y: 50 },
        { id: "B", label: "B", x: 36, y: 20 },
        { id: "C", label: "C", x: 36, y: 80 },
        { id: "D", label: "D", x: 62, y: 20 },
        { id: "E", label: "E", x: 62, y: 80 },
        { id: "F", label: "F", x: 88, y: 50 },
      ],
      edges: [
        { from: "A", to: "B", weight: 7 },
        { from: "A", to: "C", weight: 2 },
        { from: "C", to: "B", weight: 3 },
        { from: "B", to: "D", weight: 4 },
        { from: "C", to: "E", weight: 8 },
        { from: "B", to: "E", weight: 2 },
        { from: "E", to: "D", weight: 1 },
        { from: "D", to: "F", weight: 5 },
        { from: "E", to: "F", weight: 4 },
      ],
    },
  },
  {
    id: "grafo-desconexo",
    label: "Grafo desconexo (sem caminho)",
    description:
      "Duas componentes ponderadas sem ponte entre si: F permanece com distância ∞ (inalcançável a partir de A).",
    input: {
      kind: "graph",
      directed: false,
      weighted: true,
      startNode: "A",
      targetNode: "F",
      nodes: [
        { id: "A", label: "A", x: 15, y: 32 },
        { id: "B", label: "B", x: 36, y: 18 },
        { id: "C", label: "C", x: 36, y: 72 },
        { id: "D", label: "D", x: 66, y: 22 },
        { id: "E", label: "E", x: 68, y: 74 },
        { id: "F", label: "F", x: 86, y: 48 },
      ],
      edges: [
        { from: "A", to: "B", weight: 3 },
        { from: "A", to: "C", weight: 6 },
        { from: "B", to: "C", weight: 2 },
        { from: "D", to: "E", weight: 4 },
        { from: "E", to: "F", weight: 1 },
        { from: "D", to: "F", weight: 7 },
      ],
    },
  },
];

interface NeighborEdge {
  readonly to: string;
  readonly weight: number;
}

interface HeapEntry {
  readonly node: string;
  readonly dist: number;
  readonly order: number;
}

class MinPriorityQueue {
  private readonly heap: HeapEntry[] = [];
  private seq = 0;

  get size(): number {
    return this.heap.length;
  }

  push(node: string, dist: number): number {
    this.seq += 1;
    this.heap.push({ node, dist, order: this.seq });
    return this.siftUp(this.heap.length - 1);
  }

  pop(): { readonly entry: HeapEntry | undefined; readonly swaps: number } {
    if (this.heap.length === 0) {
      return { entry: undefined, swaps: 0 };
    }
    const top = this.heap[0];
    const last = this.heap.pop();
    if (this.heap.length > 0 && last !== undefined) {
      this.heap[0] = last;
      const swaps = this.siftDown(0);
      return { entry: top, swaps };
    }
    return { entry: top, swaps: 0 };
  }

  formatSnapshot(settled: ReadonlySet<string>): string[] {
    const bestByNode = new Map<string, number>();
    for (const item of this.heap) {
      if (settled.has(item.node)) continue;
      const prev = bestByNode.get(item.node);
      if (prev === undefined || item.dist < prev) {
        bestByNode.set(item.node, item.dist);
      }
    }
    return Array.from(bestByNode.entries())
      .sort((a, b) => (a[1] !== b[1] ? a[1] - b[1] : a[0].localeCompare(b[0])))
      .map(([node, dist]) => `${node} (${dist})`);
  }

  private precedes(a: HeapEntry, b: HeapEntry): boolean {
    if (a.dist !== b.dist) return a.dist < b.dist;
    return a.order < b.order;
  }

  private siftUp(startIdx: number): number {
    let idx = startIdx;
    let ops = 0;
    while (idx > 0) {
      const parentIdx = Math.floor((idx - 1) / 2);
      const current = this.heap[idx];
      const parent = this.heap[parentIdx];
      if (!current || !parent) break;
      ops += 1;
      if (this.precedes(current, parent)) {
        this.heap[idx] = parent;
        this.heap[parentIdx] = current;
        idx = parentIdx;
      } else {
        break;
      }
    }
    return ops;
  }

  private siftDown(startIdx: number): number {
    let idx = startIdx;
    let ops = 0;
    const length = this.heap.length;
    while (true) {
      const leftIdx = idx * 2 + 1;
      const rightIdx = idx * 2 + 2;
      let smallestIdx = idx;

      const currentSmallest = this.heap[smallestIdx];
      const left = this.heap[leftIdx];
      if (leftIdx < length && left && currentSmallest) {
        ops += 1;
        if (this.precedes(left, currentSmallest)) {
          smallestIdx = leftIdx;
        }
      }

      const updatedSmallest = this.heap[smallestIdx];
      const right = this.heap[rightIdx];
      if (rightIdx < length && right && updatedSmallest) {
        ops += 1;
        if (this.precedes(right, updatedSmallest)) {
          smallestIdx = rightIdx;
        }
      }

      if (smallestIdx === idx) break;
      const a = this.heap[idx];
      const b = this.heap[smallestIdx];
      if (!a || !b) break;
      this.heap[idx] = b;
      this.heap[smallestIdx] = a;
      idx = smallestIdx;
    }
    return ops;
  }
}

function createLayeredBenchmarkGraph(size: number): AlgorithmInput {
  const count = Math.max(2, Math.trunc(size));
  const cols = Math.ceil(count / 2);
  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];

  for (let i = 0; i < count; i += 1) {
    const col = Math.floor(i / 2);
    const row = i % 2;
    const x = cols <= 1 ? 50 : Math.round(10 + (col / (cols - 1)) * 80);
    const y = row === 0 ? 28 : 72;
    nodes.push({ id: `N${i}`, label: `N${i}`, x, y });

    if (i + 1 < count) {
      edges.push({ from: `N${i}`, to: `N${i + 1}`, weight: 1 });
    }
    if (i + 2 < count) {
      edges.push({ from: `N${i}`, to: `N${i + 2}`, weight: 3 });
    }
    if (row === 0 && i + 3 < count) {
      edges.push({ from: `N${i}`, to: `N${i + 3}`, weight: 5 });
    }
  }

  return {
    kind: "graph",
    nodes,
    edges,
    directed: true,
    weighted: true,
    startNode: "N0",
    targetNode: `N${count - 1}`,
  };
}

function setEdgeState(
  edgeStates: Record<string, GraphEdgeState>,
  u: string,
  v: string,
  directed: boolean,
  state: GraphEdgeState
): void {
  edgeStates[`${u}->${v}`] = state;
  if (!directed) {
    edgeStates[`${v}->${u}`] = state;
  }
}

function getEdgeState(
  edgeStates: Readonly<Record<string, GraphEdgeState>>,
  u: string,
  v: string,
  directed: boolean
): GraphEdgeState {
  const forward = edgeStates[`${u}->${v}`];
  if (forward !== undefined) return forward;
  if (!directed) {
    const reverse = edgeStates[`${v}->${u}`];
    if (reverse !== undefined) return reverse;
  }
  return "default";
}

function buildWeightedAdjacency(
  nodes: readonly GraphNode[],
  edges: readonly GraphEdge[],
  directed: boolean
): Map<string, NeighborEdge[]> {
  const validIds = new Set(nodes.map((n) => n.id));
  const adj = new Map<string, NeighborEdge[]>();
  for (const node of nodes) {
    adj.set(node.id, []);
  }
  for (const edge of edges) {
    if (!validIds.has(edge.from) || !validIds.has(edge.to)) {
      continue;
    }
    const safeWeight = Math.max(0, edge.weight);
    const fromList = adj.get(edge.from);
    if (fromList) {
      fromList.push({ to: edge.to, weight: safeWeight });
    }
    if (!directed && edge.from !== edge.to) {
      const toList = adj.get(edge.to);
      if (toList) {
        toList.push({ to: edge.from, weight: safeWeight });
      }
    }
  }
  return adj;
}

function reconstructPath(
  parent: ReadonlyMap<string, string>,
  startNode: string,
  targetNode: string
): string[] {
  const reversed: string[] = [];
  let cursor: string | undefined = targetNode;
  const seen = new Set<string>();

  while (cursor !== undefined && !seen.has(cursor)) {
    seen.add(cursor);
    reversed.push(cursor);
    if (cursor === startNode) {
      reversed.reverse();
      return reversed;
    }
    cursor = parent.get(cursor);
  }
  return [];
}

function runDijkstra(input: AlgorithmInput): AlgorithmRunOutput {
  if (input.kind !== "graph") {
    throw new Error("Entrada incompatível para o Algoritmo de Dijkstra.");
  }

  const nodes: GraphNode[] = input.nodes.map((n) => ({ ...n }));
  const edges: GraphEdge[] = input.edges.map((e) => ({ ...e }));
  const { directed, startNode, targetNode } = input;

  const steps: AlgorithmStep[] = [];
  const nodeStates: Record<string, GraphNodeState> = {};
  const edgeStates: Record<string, GraphEdgeState> = {};
  const distances: Record<string, number | null> = {};
  const pq = new MinPriorityQueue();
  const settled = new Set<string>();
  const visitOrder: string[] = [];
  let comparisons = 0;
  let writes = 0;

  const pushStep = (
    activeLine: number,
    narration: string,
    variables: Readonly<Record<string, VariableScalar>>,
    currentPath: readonly string[] = []
  ): void => {
    steps.push({
      activeLine,
      narration,
      variables: { ...variables },
      metrics: {
        comparisons,
        writes,
        totalOperations: comparisons + writes,
      },
      visual: {
        kind: "graph",
        nodes: nodes.map((n) => ({ ...n })),
        edges: edges.map((e) => ({ ...e })),
        directed,
        weighted: true,
        nodeStates: { ...nodeStates },
        edgeStates: { ...edgeStates },
        distances: { ...distances },
        frontier: pq.formatSnapshot(settled),
        frontierLabel: FRONTIER_LABEL,
        path: [...currentPath],
      },
    });
  };

  if (nodes.length === 0) {
    pushStep(11, "Grafo vazio: nenhum vértice disponível para calcular caminhos mínimos.", {
      origem: startNode,
      destino: targetNode,
    });
    return {
      steps,
      outcome: {
        kind: "graph-result",
        reachable: false,
        visitOrder: [],
        path: [],
        totalCost: null,
      },
    };
  }

  const nodeIds = new Set(nodes.map((n) => n.id));
  for (const node of nodes) {
    nodeStates[node.id] = "unvisited";
    distances[node.id] = null;
  }

  if (nodeIds.has(targetNode)) {
    nodeStates[targetNode] = "target";
  }

  if (!nodeIds.has(startNode)) {
    pushStep(
      11,
      `Vértice de origem "${startNode}" não pertence ao grafo; execução encerrada.`,
      { origem: startNode, destino: targetNode }
    );
    return {
      steps,
      outcome: {
        kind: "graph-result",
        reachable: false,
        visitOrder: [],
        path: [],
        totalCost: null,
      },
    };
  }

  const adj = buildWeightedAdjacency(nodes, edges, directed);
  const parent = new Map<string, string>();

  distances[startNode] = 0;
  nodeStates[startNode] = "frontier";
  comparisons += pq.push(startNode, 0);
  writes += 2;

  pushStep(
    2,
    `Inicializamos dist[${startNode}] = 0, demais vértices com ∞ e inserimos (${startNode}, 0) na fila de prioridade.`,
    { origem: startNode, destino: targetNode, filaPrioridade: pq.size }
  );

  while (pq.size > 0) {
    comparisons += 1;
    const popped = pq.pop();
    comparisons += popped.swaps;
    const entry = popped.entry;
    if (!entry) {
      break;
    }
    writes += 1;

    const { node: u, dist: d } = entry;
    comparisons += 1;
    if (settled.has(u)) {
      continue;
    }

    settled.add(u);
    visitOrder.push(u);
    nodeStates[u] = "current";
    writes += 1;

    comparisons += 1;
    if (u === targetNode) {
      const path =
        startNode === targetNode
          ? [startNode]
          : reconstructPath(parent, startNode, targetNode);

      for (const pNode of path) {
        nodeStates[pNode] = "path";
      }
      for (let i = 0; i + 1 < path.length; i += 1) {
        const from = path[i];
        const to = path[i + 1];
        if (from !== undefined && to !== undefined) {
          setEdgeState(edgeStates, from, to, directed, "path");
        }
      }

      pushStep(
        6,
        `Extraímos o destino ${targetNode} com custo mínimo definitivo ${d}! Caminho ótimo: ${path.join(" → ")}.`,
        { u, custoMinimo: d, arestasNoCaminho: Math.max(0, path.length - 1) },
        path
      );

      return {
        steps,
        outcome: {
          kind: "graph-result",
          reachable: true,
          visitOrder,
          path,
          totalCost: d,
        },
      };
    }

    pushStep(
      4,
      `Extraímos ${u} com menor distância provisória d = ${d} e fechamos seu custo ótimo.`,
      { u, distU: d, fechados: settled.size }
    );

    const neighbors = adj.get(u) ?? [];
    for (const { to: v, weight } of neighbors) {
      comparisons += 1;
      if (settled.has(v)) {
        continue;
      }

      const prevEdge = getEdgeState(edgeStates, u, v, directed);
      setEdgeState(edgeStates, u, v, directed, "active");

      const candidate = d + weight;
      const currentDist = distances[v] ?? null;
      comparisons += 1;

      if (currentDist === null || candidate < currentDist) {
        const prevParent = parent.get(v);
        if (prevParent !== undefined) {
          setEdgeState(edgeStates, prevParent, v, directed, "default");
        }

        distances[v] = candidate;
        parent.set(v, u);
        comparisons += pq.push(v, candidate);
        writes += 2;

        nodeStates[v] = "frontier";
        setEdgeState(edgeStates, u, v, directed, "relaxed");

        const beforeText = currentDist === null ? "∞" : String(currentDist);
        pushStep(
          10,
          `Relaxamento em ${u} → ${v} (peso ${weight}): dist[${v}] cai de ${beforeText} para ${candidate}.`,
          { u, v, peso: weight, novaDist: candidate, distAnterior: currentDist }
        );
      } else {
        pushStep(
          9,
          `Aresta ${u} → ${v} (peso ${weight}) oferece ${candidate} ≥ dist[${v}] = ${currentDist}; sem melhora.`,
          { u, v, peso: weight, tentativa: candidate, distV: currentDist }
        );
        setEdgeState(edgeStates, u, v, directed, prevEdge);
      }
    }

    nodeStates[u] = u === startNode ? "start" : "visited";
  }

  comparisons += 1;
  pushStep(
    11,
    `Fila de prioridade vazia: ${targetNode} permanece com distância ∞ (inalcançável a partir de ${startNode}).`,
    { origem: startNode, destino: targetNode, custoMinimo: null }
  );

  return {
    steps,
    outcome: {
      kind: "graph-result",
      reachable: false,
      visitOrder,
      path: [],
      totalCost: null,
    },
  };
}

export const dijkstraModule: AlgorithmModule = {
  slug: "dijkstra",
  name: "Algoritmo de Dijkstra",
  category: "graphs",
  status: "pronto",
  disciplines: ["fpaa", "grafos"],
  inputKind: "graph",
  summary:
    "Determina caminhos de custo mínimo a partir da origem em grafos com pesos não-negativos usando extração gulosa por fila de prioridade e relaxamento de arestas.",
  invariant:
    "Todo vértice extraído e fechado da fila de prioridade já possui sua distância mínima global definitiva desde a origem.",
  complexity: {
    best: "O(E + V log V)",
    average: "O((V + E) log V)",
    worst: "O((V + E) log V)",
    space: "O(V)",
  },
  pseudocode: PSEUDOCODE,
  presets: PRESETS,
  benchmarkSizes: [6, 10, 16, 24, 36],
  createBenchmarkInput: createLayeredBenchmarkGraph,
  run: runDijkstra,
};
