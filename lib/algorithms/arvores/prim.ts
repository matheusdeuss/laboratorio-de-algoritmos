import type { AlgorithmModule, GraphEdge, GraphEdgeState, GraphNodeState } from "../../types";
import { adjacency, benchmarkGraph, createTracer, edgeKey, edgeName, expectInput, graphVisual } from "../shared";
import { TREE_PRESETS } from "./presets";

export const primModule: AlgorithmModule = {
  slug: "prim",
  name: "Prim",
  category: "arvores",
  status: "pronto",
  disciplines: ["grafos"],
  inputKind: "graph",
  graphEditor: { start: true, target: false },
  summary: "Faz a árvore crescer a partir de um vértice, sempre pela ligação mais barata.",
  invariant: "A árvore construída é parte de alguma árvore geradora mínima.",
  complexity: { best: "O(V²)", average: "O(V²)", worst: "O(V²)", space: "O(V)" },
  pseudocode: [
    "custo[v] ← ∞ para todo vértice; custo[origem] ← 0",
    "enquanto houver vértice fora da árvore faça",
    "  u ← vértice de fora com o menor custo",
    "  colocar u na árvore, pela aresta que deu esse custo",
    "  para cada vizinho v de u fora da árvore faça",
    "    se peso(u, v) < custo[v] então",
    "      custo[v] ← peso(u, v); ligação[v] ← u",
    "retornar a árvore",
  ],
  presets: TREE_PRESETS,
  benchmarkSizes: [4, 6, 8, 10, 12, 14],
  createBenchmarkInput: (size) => benchmarkGraph(size, { directed: false }),
  run(raw) {
    const input = expectInput(raw, "graph");
    const tracer = createTracer();
    const neighbors = adjacency({ ...input, directed: false });
    const key = new Map<string, number>(input.nodes.map((node) => [node.id, Infinity]));
    const link = new Map<string, GraphEdge>();
    const inside = new Set<string>();
    const edgeStates: Record<string, GraphEdgeState> = {};
    const tree: GraphEdge[] = [];
    let cost = 0;
    let components = 0;

    const show = (line: number, narration: string, current = ""): void => {
      const nodeStates: Record<string, GraphNodeState> = {};
      for (const node of input.nodes) {
        if (inside.has(node.id)) nodeStates[node.id] = "visited";
        else if (Number.isFinite(key.get(node.id))) nodeStates[node.id] = "frontier";
      }
      if (current) nodeStates[current] = "current";
      tracer.push(
        line,
        narration,
        { u: current || "—", custo: cost },
        graphVisual(input, {
          nodeStates,
          edgeStates,
          nodeLabels: Object.fromEntries(
            input.nodes.map((node) => {
              const value = key.get(node.id) ?? Infinity;
              return [node.id, inside.has(node.id) ? "na árvore" : `custo ${Number.isFinite(value) ? value : "∞"}`];
            })
          ),
          summaryBadge: `custo da árvore: ${cost}`,
          legend: [
            { cor: "amarelo", texto: "entrando agora" },
            { cor: "laranja", texto: "alcançável" },
            { cor: "cinza", texto: "na árvore" },
            { cor: "verde", texto: "aresta escolhida" },
          ],
        })
      );
    };

    const start = input.nodes.some((node) => node.id === input.startNode) ? input.startNode : (input.nodes[0]?.id ?? "");
    if (start) key.set(start, 0);
    tracer.write();
    show(1, `Só ${start || "ninguém"} tem custo conhecido: a árvore começa por ele.`);
    while (inside.size < input.nodes.length) {
      let u = "";
      for (const node of input.nodes) {
        if (inside.has(node.id)) continue;
        if (u) tracer.compare();
        if (!u || (key.get(node.id) ?? Infinity) < (key.get(u) ?? Infinity)) u = node.id;
      }
      if (!Number.isFinite(key.get(u))) {
        u = input.nodes.find((node) => !inside.has(node.id))?.id ?? u;
        key.set(u, 0);
      }
      const edge = link.get(u);
      inside.add(u);
      tracer.write();
      if (edge) {
        tree.push(edge);
        cost += edge.weight;
        edgeStates[edgeKey(edge.from, edge.to)] = "path";
        show(4, `${u} tem o menor custo de fora: entra pela aresta ${edgeName(edge)}, de peso ${edge.weight}.`, u);
      } else {
        components += 1;
        show(4, components === 1 ? `${u} é o primeiro vértice da árvore.` : `Nada alcança o resto: uma nova árvore começa em ${u}.`, u);
      }
      for (const next of neighbors.get(u) ?? []) {
        if (inside.has(next.id)) continue;
        tracer.compare();
        if (next.weight < (key.get(next.id) ?? Infinity)) {
          const old = link.get(next.id);
          if (old) delete edgeStates[edgeKey(old.from, old.to)];
          key.set(next.id, next.weight);
          link.set(next.id, next.edge);
          edgeStates[edgeKey(next.edge.from, next.edge.to)] = "relaxed";
          tracer.write(2);
          show(7, `${next.id} agora pode entrar pagando ${next.weight}, por ${u}.`, u);
        }
      }
    }
    for (const [name, state] of Object.entries(edgeStates)) {
      if (state !== "path") delete edgeStates[name];
    }
    const spanning = components <= 1;
    show(8, spanning ? `Árvore geradora mínima pronta, com custo ${cost}.` : `O grafo não é conexo: floresta mínima de custo ${cost}.`);
    return { steps: tracer.steps, outcome: { kind: "tree-result", edges: tree, totalCost: cost, spanning } };
  },
};
