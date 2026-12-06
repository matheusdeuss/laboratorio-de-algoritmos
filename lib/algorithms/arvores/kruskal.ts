import type { AlgorithmModule, GraphEdge, GraphEdgeState, GraphNodeState } from "../../types";
import { benchmarkGraph, createTracer, edgeKey, edgeName, expectInput, graphVisual, stableSort } from "../shared";
import { TREE_PRESETS } from "./presets";

export const kruskalModule: AlgorithmModule = {
  slug: "kruskal",
  name: "Kruskal",
  category: "arvores",
  status: "pronto",
  disciplines: ["fpaa", "grafos"],
  inputKind: "graph",
  graphEditor: { start: false, target: false },
  summary: "Percorre as arestas da mais barata para a mais cara e pula as que fecham ciclo.",
  invariant: "As arestas escolhidas formam uma floresta contida em alguma árvore geradora mínima.",
  complexity: { best: "O(E log E)", average: "O(E log E)", worst: "O(E log E)", space: "O(V + E)" },
  pseudocode: [
    "ordenar as arestas pelo peso",
    "cada vértice começa no próprio grupo",
    "para cada aresta (u, v), da mais barata para a mais cara, faça",
    "  se grupo(u) ≠ grupo(v) então",
    "    colocar (u, v) na árvore e unir os grupos",
    "  senão pular: a aresta fecharia um ciclo",
    "  se a árvore já tem V − 1 arestas então parar",
    "retornar a árvore",
  ],
  presets: TREE_PRESETS,
  benchmarkSizes: [4, 6, 8, 10, 12, 14],
  createBenchmarkInput: (size) => benchmarkGraph(size, { directed: false }),
  run(raw) {
    const input = expectInput(raw, "graph");
    const tracer = createTracer();
    const sorted = stableSort(input.edges, (a, b) => {
      tracer.compare();
      return a.weight - b.weight;
    });
    const parent = new Map(input.nodes.map((node) => [node.id, node.id]));
    const find = (id: string): string => {
      let root = id;
      while ((parent.get(root) ?? root) !== root) root = parent.get(root) ?? root;
      return root;
    };
    const edgeStates: Record<string, GraphEdgeState> = {};
    const tree: GraphEdge[] = [];
    let cost = 0;

    const show = (line: number, narration: string, next: number, looking?: GraphEdge): void => {
      const nodeStates: Record<string, GraphNodeState> = {};
      for (const edge of tree) {
        nodeStates[edge.from] = "visited";
        nodeStates[edge.to] = "visited";
      }
      if (looking) {
        nodeStates[looking.from] = "current";
        nodeStates[looking.to] = "current";
      }
      tracer.push(
        line,
        narration,
        { custo: cost, arestas: tree.length },
        graphVisual(input, {
          nodeStates,
          edgeStates,
          frontier: sorted.slice(next).map((edge) => `${edgeName(edge)} (${edge.weight})`),
          frontierLabel: "Próximas arestas",
          nodeLabels: Object.fromEntries(input.nodes.map((node) => [node.id, `grupo ${find(node.id)}`])),
          summaryBadge: `custo da árvore: ${cost}`,
          legend: [
            { cor: "amarelo", texto: "aresta em análise" },
            { cor: "verde", texto: "na árvore" },
            { cor: "lilas", texto: "fecharia ciclo" },
          ],
        })
      );
    };

    show(1, "As arestas foram ordenadas pelo peso e cada vértice está sozinho no próprio grupo.", 0);
    for (let index = 0; index < sorted.length; index += 1) {
      const edge = sorted[index];
      if (!edge) continue;
      const key = edgeKey(edge.from, edge.to);
      edgeStates[key] = "active";
      show(3, `Analisa ${edgeName(edge)}, de peso ${edge.weight}.`, index + 1, edge);
      const a = find(edge.from);
      const b = find(edge.to);
      tracer.compare();
      if (a !== b) {
        parent.set(b, a);
        tree.push(edge);
        cost += edge.weight;
        edgeStates[key] = "path";
        tracer.write(2);
        show(5, `${edge.from} e ${edge.to} estão em grupos diferentes: a aresta entra na árvore.`, index + 1);
      } else {
        edgeStates[key] = "residual";
        show(6, `${edge.from} e ${edge.to} já estão ligados: a aresta fecharia um ciclo.`, index + 1);
      }
      if (tree.length === input.nodes.length - 1) break;
    }
    const spanning = tree.length === Math.max(0, input.nodes.length - 1);
    show(
      8,
      spanning
        ? `Árvore geradora mínima pronta, com custo ${cost}.`
        : `O grafo não é conexo: o resultado é uma floresta mínima de custo ${cost}.`,
      sorted.length
    );
    return { steps: tracer.steps, outcome: { kind: "tree-result", edges: tree, totalCost: cost, spanning } };
  },
};
