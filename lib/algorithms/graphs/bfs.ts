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

const FRONTIER_LABEL = "Fila (FIFO)";

const PSEUDOCODE: readonly string[] = [
  "inicializar dist[v] ← ∞, pai[v] ← nulo para todo vértice v",
  "dist[origem] ← 0; enfileirar(fila, origem)",
  "enquanto fila não estiver vazia faça",
  "  u ← desenfileirar(fila)",
  "  se u = destino então reconstruir caminho por pai[]",
  "  para cada vizinho v adjacente a u faça",
  "    se dist[v] = ∞ então",
  "      dist[v] ← dist[u] + 1; pai[v] ← u",
  "      enfileirar(fila, v)",
  "retornar destino inalcançável (sem caminho)",
];

const PRESETS: readonly [AlgorithmPreset, ...AlgorithmPreset[]] = [
  {
    id: "malha-camadas",
    label: "Malha em camadas",
    description:
      "Grafo conexo com ciclos onde a BFS descobre o menor número de saltos nível a nível de A até F.",
    input: {
      kind: "graph",
      directed: false,
      weighted: false,
      startNode: "A",
      targetNode: "F",
      nodes: [
        { id: "A", label: "A", x: 14, y: 50 },
        { id: "B", label: "B", x: 36, y: 22 },
        { id: "C", label: "C", x: 36, y: 78 },
        { id: "D", label: "D", x: 62, y: 22 },
        { id: "E", label: "E", x: 62, y: 78 },
        { id: "F", label: "F", x: 86, y: 50 },
      ],
      edges: [
        { from: "A", to: "B", weight: 4 },
        { from: "A", to: "C", weight: 2 },
        { from: "B", to: "C", weight: 1 },
        { from: "B", to: "D", weight: 5 },
        { from: "C", to: "E", weight: 8 },
        { from: "D", to: "E", weight: 2 },
        { from: "D", to: "F", weight: 6 },
        { from: "E", to: "F", weight: 3 },
      ],
    },
  },
  {
    id: "digrafo-ciclico",
    label: "Dígrafo com ciclos",
    description:
      "Grafo direcionado com arestas de retorno onde o controle de visitados impede laços infinitos.",
    input: {
      kind: "graph",
      directed: true,
      weighted: false,
      startNode: "A",
      targetNode: "F",
      nodes: [
        { id: "A", label: "A", x: 14, y: 48 },
        { id: "B", label: "B", x: 36, y: 20 },
        { id: "C", label: "C", x: 38, y: 78 },
        { id: "D", label: "D", x: 62, y: 22 },
        { id: "E", label: "E", x: 64, y: 76 },
        { id: "F", label: "F", x: 86, y: 48 },
      ],
      edges: [
        { from: "A", to: "B", weight: 2 },
        { from: "A", to: "C", weight: 3 },
        { from: "B", to: "D", weight: 4 },
        { from: "D", to: "B", weight: 1 },
        { from: "C", to: "B", weight: 2 },
        { from: "C", to: "E", weight: 5 },
        { from: "E", to: "A", weight: 2 },
        { from: "D", to: "F", weight: 3 },
        { from: "E", to: "F", weight: 1 },
      ],
    },
  },
  {
    id: "grafo-desconexo",
    label: "Grafo desconexo (sem caminho)",
    description:
      "Duas componentes conexas isoladas: a busca esgota a componente de A sem conseguir alcançar F.",
    input: {
      kind: "graph",
      directed: false,
      weighted: false,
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
        { from: "A", to: "B", weight: 2 },
        { from: "A", to: "C", weight: 4 },
        { from: "B", to: "C", weight: 1 },
        { from: "D", to: "E", weight: 3 },
        { from: "E", to: "F", weight: 2 },
        { from: "D", to: "F", weight: 5 },
      ],
    },
  },
];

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
    weighted: false,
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

function buildAdjacency(
  nodes: readonly GraphNode[],
  edges: readonly GraphEdge[],
  directed: boolean
): Map<string, string[]> {
  const validIds = new Set(nodes.map((n) => n.id));
  const adj = new Map<string, string[]>();
  for (const node of nodes) {
    adj.set(node.id, []);
  }
  for (const edge of edges) {
    if (!validIds.has(edge.from) || !validIds.has(edge.to)) {
      continue;
    }
    const fromList = adj.get(edge.from);
    if (fromList) {
      fromList.push(edge.to);
    }
    if (!directed && edge.from !== edge.to) {
      const toList = adj.get(edge.to);
      if (toList) {
        toList.push(edge.from);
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

function runBfs(input: AlgorithmInput): AlgorithmRunOutput {
  if (input.kind !== "graph") {
    throw new Error("Entrada incompatível para Busca em Largura (BFS).");
  }

  const nodes: GraphNode[] = input.nodes.map((n) => ({ ...n }));
  const edges: GraphEdge[] = input.edges.map((e) => ({ ...e }));
  const { directed, weighted, startNode, targetNode } = input;

  const steps: AlgorithmStep[] = [];
  const nodeStates: Record<string, GraphNodeState> = {};
  const edgeStates: Record<string, GraphEdgeState> = {};
  const distances: Record<string, number | null> = {};
  const queue: string[] = [];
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
        weighted,
        nodeStates: { ...nodeStates },
        edgeStates: { ...edgeStates },
        distances: { ...distances },
        frontier: [...queue],
        frontierLabel: FRONTIER_LABEL,
        path: [...currentPath],
      },
    });
  };

  if (nodes.length === 0) {
    pushStep(10, "Grafo vazio: nenhum vértice disponível para iniciar a busca.", {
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
      10,
      `Vértice de origem "${startNode}" não pertence ao grafo; busca encerrada.`,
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

  const adj = buildAdjacency(nodes, edges, directed);
  const parent = new Map<string, string>();

  distances[startNode] = 0;
  nodeStates[startNode] = "frontier";
  queue.push(startNode);
  writes += 2;

  pushStep(
    2,
    `Inicializamos dist[${startNode}] = 0, demais vértices com ∞ e enfileiramos ${startNode}.`,
    { origem: startNode, destino: targetNode, tamanhoFila: queue.length }
  );

  while (queue.length > 0) {
    comparisons += 1;
    const u = queue.shift();
    if (u === undefined) {
      break;
    }
    writes += 1;
    visitOrder.push(u);
    nodeStates[u] = "current";
    const uDist = distances[u] ?? 0;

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

      const hops = path.length > 0 ? path.length - 1 : 0;
      pushStep(
        5,
        `Destino ${targetNode} alcançado com ${hops} salto(s): ${path.join(" → ")}.`,
        { u, destino: targetNode, saltos: hops, visitados: visitOrder.length },
        path
      );

      return {
        steps,
        outcome: {
          kind: "graph-result",
          reachable: true,
          visitOrder,
          path,
          totalCost: hops,
        },
      };
    }

    pushStep(
      4,
      `Desenfileiramos ${u} (camada d = ${uDist}) para inspecionar seus vizinhos.`,
      { u, distU: uDist, tamanhoFila: queue.length }
    );

    const neighbors = adj.get(u) ?? [];
    for (const v of neighbors) {
      const prevEdge = getEdgeState(edgeStates, u, v, directed);
      setEdgeState(edgeStates, u, v, directed, "active");
      const currentDist = distances[v] ?? null;
      comparisons += 1;

      if (currentDist === null) {
        const nextDist = uDist + 1;
        distances[v] = nextDist;
        parent.set(v, u);
        queue.push(v);
        writes += 2;

        nodeStates[v] = "frontier";
        setEdgeState(edgeStates, u, v, directed, "tree");

        pushStep(
          9,
          `Descobrimos ${v} via ${u}: dist[${v}] ← ${nextDist} e ${v} entra no fim da fila.`,
          { u, v, distV: nextDist, tamanhoFila: queue.length }
        );
      } else {
        pushStep(
          7,
          `Vizinho ${v} já possui dist[${v}] = ${currentDist}; aresta ${u} → ${v} não gera novo enfileiramento.`,
          { u, v, distV: currentDist, tamanhoFila: queue.length }
        );
        setEdgeState(edgeStates, u, v, directed, prevEdge);
      }
    }

    nodeStates[u] = u === startNode ? "start" : "visited";
  }

  comparisons += 1;
  pushStep(
    10,
    `A fila esvaziou após visitar [${visitOrder.join(", ")}] sem alcançar ${targetNode}.`,
    { origem: startNode, destino: targetNode, alcancavel: false }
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

export const bfsModule: AlgorithmModule = {
  slug: "bfs",
  name: "Busca em Largura (BFS)",
  category: "graphs",
  status: "pronto",
  disciplines: ["fpaa", "grafos"],
  inputKind: "graph",
  summary:
    "Explora o grafo camada por camada usando uma fila FIFO, garantindo o caminho com menor número de arestas em grafos não ponderados.",
  invariant:
    "A fila mantém vértices em ordem não-decrescente de distância em saltos, e todo vértice descoberto já recebe sua distância mínima em arestas desde a origem.",
  complexity: {
    best: "O(1)",
    average: "O(V + E)",
    worst: "O(V + E)",
    space: "O(V)",
  },
  pseudocode: PSEUDOCODE,
  presets: PRESETS,
  benchmarkSizes: [6, 10, 16, 24, 36],
  createBenchmarkInput: createLayeredBenchmarkGraph,
  run: runBfs,
};
