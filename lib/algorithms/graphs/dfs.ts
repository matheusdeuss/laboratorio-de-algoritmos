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

const FRONTIER_LABEL = "Pilha (DFS)";

const PSEUDOCODE: readonly string[] = [
  "marcar todos os vértices como não visitados; pilha ← []",
  "marcar origem como visitado e empilhar(pilha, origem)",
  "enquanto pilha não estiver vazia faça",
  "  u ← topo(pilha)",
  "  se u = destino então reconstruir caminho da pilha",
  "  se u possui próximo vizinho v ainda não inspecionado então",
  "    se v não foi visitado então",
  "      pai[v] ← u; marcar v visitado; empilhar(pilha, v)",
  "  senão desempilhar(pilha) // backtracking",
  "retornar destino inalcançável (sem caminho)",
];

const PRESETS: readonly [AlgorithmPreset, ...AlgorithmPreset[]] = [
  {
    id: "labirinto-ramificado",
    label: "Labirinto ramificado",
    description:
      "Grafo com beco sem saída e ciclo onde a DFS mergulha em profundidade e faz backtracking na pilha.",
    input: {
      kind: "graph",
      directed: false,
      weighted: false,
      startNode: "A",
      targetNode: "F",
      nodes: [
        { id: "A", label: "A", x: 14, y: 50 },
        { id: "B", label: "B", x: 36, y: 22 },
        { id: "C", label: "C", x: 60, y: 18 },
        { id: "D", label: "D", x: 38, y: 78 },
        { id: "E", label: "E", x: 64, y: 72 },
        { id: "F", label: "F", x: 86, y: 50 },
      ],
      edges: [
        { from: "A", to: "B", weight: 2 },
        { from: "B", to: "C", weight: 3 },
        { from: "A", to: "D", weight: 4 },
        { from: "D", to: "E", weight: 2 },
        { from: "E", to: "B", weight: 1 },
        { from: "E", to: "F", weight: 3 },
      ],
    },
  },
  {
    id: "digrafo-ciclico",
    label: "Dígrafo com ciclos",
    description:
      "Grafo direcionado com arestas de retorno e cruzamento explorado em profundidade.",
    input: {
      kind: "graph",
      directed: true,
      weighted: false,
      startNode: "A",
      targetNode: "F",
      nodes: [
        { id: "A", label: "A", x: 14, y: 48 },
        { id: "B", label: "B", x: 36, y: 20 },
        { id: "C", label: "C", x: 62, y: 20 },
        { id: "D", label: "D", x: 38, y: 78 },
        { id: "E", label: "E", x: 64, y: 78 },
        { id: "F", label: "F", x: 86, y: 48 },
      ],
      edges: [
        { from: "A", to: "B", weight: 2 },
        { from: "B", to: "C", weight: 2 },
        { from: "C", to: "A", weight: 1 },
        { from: "A", to: "D", weight: 3 },
        { from: "D", to: "B", weight: 2 },
        { from: "D", to: "E", weight: 4 },
        { from: "E", to: "F", weight: 2 },
      ],
    },
  },
  {
    id: "grafo-desconexo",
    label: "Grafo desconexo (sem caminho)",
    description:
      "Duas componentes separadas: a pilha percorre e desempilha toda a componente de A sem atingir F.",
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
        { from: "B", to: "C", weight: 1 },
        { from: "A", to: "C", weight: 4 },
        { from: "D", to: "E", weight: 3 },
        { from: "E", to: "F", weight: 2 },
        { from: "D", to: "F", weight: 5 },
      ],
    },
  },
];

interface DfsFrame {
  readonly node: string;
  nextIndex: number;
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

function runDfs(input: AlgorithmInput): AlgorithmRunOutput {
  if (input.kind !== "graph") {
    throw new Error("Entrada incompatível para Busca em Profundidade (DFS).");
  }

  const nodes: GraphNode[] = input.nodes.map((n) => ({ ...n }));
  const edges: GraphEdge[] = input.edges.map((e) => ({ ...e }));
  const { directed, weighted, startNode, targetNode } = input;

  const steps: AlgorithmStep[] = [];
  const nodeStates: Record<string, GraphNodeState> = {};
  const edgeStates: Record<string, GraphEdgeState> = {};
  const distances: Record<string, number | null> = {};
  const stack: DfsFrame[] = [];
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
        frontier: stack.map((frame) => frame.node),
        frontierLabel: FRONTIER_LABEL,
        path: [...currentPath],
      },
    });
  };

  if (nodes.length === 0) {
    pushStep(10, "Grafo vazio: nenhum vértice disponível para explorar.", {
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
  }

  if (nodeIds.has(targetNode)) {
    nodeStates[targetNode] = "target";
  }

  if (!nodeIds.has(startNode)) {
    pushStep(
      10,
      `Vértice de origem "${startNode}" não existe no grafo; busca encerrada.`,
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
  const visited = new Set<string>([startNode]);
  const parent = new Map<string, string>();

  visitOrder.push(startNode);
  stack.push({ node: startNode, nextIndex: 0 });
  nodeStates[startNode] = "current";
  writes += 2;

  pushStep(
    2,
    `Iniciamos a DFS marcando ${startNode} como visitado e empilhando-o no topo da pilha.`,
    { origem: startNode, destino: targetNode, alturaPilha: stack.length }
  );

  while (stack.length > 0) {
    comparisons += 1;
    const topFrame = stack[stack.length - 1];
    if (!topFrame) {
      break;
    }
    const u = topFrame.node;
    nodeStates[u] = "current";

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
        `Destino ${targetNode} encontrado no topo da pilha! Caminho reconstruído: ${path.join(" → ")}.`,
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

    const neighbors = adj.get(u) ?? [];
    comparisons += 1;
    if (topFrame.nextIndex < neighbors.length) {
      const v = neighbors[topFrame.nextIndex];
      topFrame.nextIndex += 1;
      if (v === undefined) {
        continue;
      }

      const prevEdge = getEdgeState(edgeStates, u, v, directed);
      setEdgeState(edgeStates, u, v, directed, "active");
      comparisons += 1;

      if (!visited.has(v)) {
        visited.add(v);
        parent.set(v, u);
        visitOrder.push(v);
        nodeStates[u] = u === startNode ? "start" : "frontier";
        nodeStates[v] = "current";
        setEdgeState(edgeStates, u, v, directed, "tree");
        stack.push({ node: v, nextIndex: 0 });
        writes += 2;

        pushStep(
          8,
          `Avançamos em profundidade por ${u} → ${v}; ${v} entra no topo da pilha (ordem #${visitOrder.length}).`,
          { u, v, alturaPilha: stack.length, visitados: visitOrder.length }
        );
      } else {
        pushStep(
          7,
          `Vizinho ${v} já foi visitado anteriormente; aresta ${u} → ${v} ignorada para evitar ciclo.`,
          { u, v, alturaPilha: stack.length }
        );
        setEdgeState(edgeStates, u, v, directed, prevEdge);
      }
    } else {
      stack.pop();
      writes += 1;
      nodeStates[u] = u === startNode ? "start" : "visited";
      const nextTop = stack[stack.length - 1];
      if (nextTop) {
        nodeStates[nextTop.node] = "current";
      }

      pushStep(
        9,
        nextTop
          ? `Sem vizinhos novos em ${u}; desempilhamos ${u} e fazemos backtracking para ${nextTop.node}.`
          : `Sem vizinhos novos em ${u}; desempilhamos ${u} e a pilha fica vazia.`,
        { desempilhado: u, topoAtual: nextTop ? nextTop.node : null, alturaPilha: stack.length }
      );
    }
  }

  comparisons += 1;
  pushStep(
    10,
    `Pilha esgotada após explorar [${visitOrder.join(", ")}]: destino ${targetNode} é inalcançável.`,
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

export const dfsModule: AlgorithmModule = {
  slug: "dfs",
  name: "Busca em Profundidade (DFS)",
  category: "graphs",
  status: "pronto",
  disciplines: ["fpaa", "grafos"],
  inputKind: "graph",
  summary:
    "Mergulha o mais fundo possível em cada ramo usando uma pilha LIFO antes de retroceder (backtracking) para ramos pendentes.",
  invariant:
    "A pilha armazena exatamente o caminho ativo desde a origem até o vértice em expansão, e o conjunto de visitados impede revisitas em ciclos.",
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
  run: runDfs,
};
