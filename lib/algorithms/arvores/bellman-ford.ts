import type { AlgorithmModule, GraphEdge, GraphEdgeState, GraphNodeState } from "../../types";
import { benchmarkGraph, createTracer, edgeKey, edgeName, expectInput, graphVisual, presetGraph } from "../shared";

const HEXAGON = {
  A: [12, 48], B: [34, 16], C: [34, 80], D: [64, 16], E: [64, 80], F: [88, 48],
} as const;
const OPTIONS = { directed: true, weighted: true, start: "A", target: "F" };

export const bellmanFordModule: AlgorithmModule = {
  slug: "bellman-ford",
  name: "Bellman-Ford",
  category: "arvores",
  status: "pronto",
  disciplines: ["grafos"],
  inputKind: "graph",
  graphEditor: { start: true, target: true, allowNegative: true },
  summary: "Relaxa todas as arestas várias vezes. Aceita pesos negativos e acusa ciclo negativo.",
  invariant: "Depois da passagem k, cada distância é no máximo a do melhor caminho com até k arestas.",
  complexity: { best: "O(E)", average: "O(V · E)", worst: "O(V · E)", space: "O(V)" },
  pseudocode: [
    "dist[v] ← ∞ para todo vértice; dist[origem] ← 0",
    "repetir V − 1 vezes:",
    "  para cada aresta (u, v) com peso w faça",
    "    se dist[u] + w < dist[v] então",
    "      dist[v] ← dist[u] + w; pai[v] ← u",
    "  se nada mudou na passagem então parar",
    "se alguma aresta ainda melhora, há ciclo negativo",
    "retornar as distâncias",
  ],
  presets: [
    { id: "negativo", label: "Aresta de peso negativo", description: "Um desvio com peso negativo barateia o caminho.", input: presetGraph(HEXAGON, "A>B:4 A>C:2 B>D:5 C>B:3 C>E:6 B>E:7 D>F:3 E>D:-4 E>F:5", OPTIONS) },
    { id: "ciclo", label: "Ciclo negativo", description: "Dar voltas no ciclo reduz o custo sem limite.", input: presetGraph(HEXAGON, "A>B:4 B>D:2 D>E:-6 E>B:1 A>C:3 C>E:5 D>F:4", OPTIONS) },
    { id: "positivo", label: "Só pesos positivos", description: "A mesma resposta do Dijkstra, com mais trabalho.", input: presetGraph(HEXAGON, "A>B:4 A>C:2 C>B:1 B>D:5 C>E:8 D>E:2 D>F:6 E>F:3", OPTIONS) },
  ],
  benchmarkSizes: [4, 6, 8, 10, 12, 14],
  createBenchmarkInput: (size) => benchmarkGraph(size, { directed: true }),
  run(raw) {
    const input = expectInput(raw, "graph");
    const tracer = createTracer();
    const arcs: GraphEdge[] = input.directed
      ? [...input.edges]
      : input.edges.flatMap((edge) => [edge, { from: edge.to, to: edge.from, weight: edge.weight }]);
    const dist = new Map<string, number>(input.nodes.map((node) => [node.id, Infinity]));
    const parent = new Map<string, string>();
    const source = input.startNode;
    let path: string[] = [];

    const distances = (): Record<string, number | null> =>
      Object.fromEntries(
        input.nodes.map((node) => {
          const value = dist.get(node.id) ?? Infinity;
          return [node.id, Number.isFinite(value) ? value : null];
        })
      );

    const show = (line: number, narration: string, pass: number, active?: GraphEdge): void => {
      const edgeStates: Record<string, GraphEdgeState> = {};
      for (const [child, from] of parent) edgeStates[edgeKey(from, child)] = "tree";
      for (let i = 1; i < path.length; i += 1) edgeStates[edgeKey(path[i - 1] ?? "", path[i] ?? "")] = "path";
      if (active) edgeStates[edgeKey(active.from, active.to)] = "active";
      const nodeStates: Record<string, GraphNodeState> = {};
      for (const node of input.nodes) {
        if (Number.isFinite(dist.get(node.id))) nodeStates[node.id] = "visited";
      }
      if (input.nodes.some((node) => node.id === source)) nodeStates[source] = "start";
      if (active) nodeStates[active.to] = "current";
      for (const id of path) nodeStates[id] = "path";
      tracer.push(
        line,
        narration,
        { passagem: pass, aresta: active ? edgeName(active, true) : "—" },
        graphVisual(input, { nodeStates, edgeStates, distances: distances(), path, summaryBadge: `passagem ${pass}` })
      );
    };

    if (dist.has(source)) dist.set(source, 0);
    tracer.write();
    show(1, `Só a origem ${source} tem distância conhecida: 0.`, 0);
    const relaxes = (arc: GraphEdge): boolean => {
      tracer.compare();
      return (dist.get(arc.from) ?? Infinity) + arc.weight < (dist.get(arc.to) ?? Infinity);
    };
    let changed = true;
    for (let pass = 1; pass < input.nodes.length && changed; pass += 1) {
      changed = false;
      for (const arc of arcs) {
        if (relaxes(arc)) {
          const value = (dist.get(arc.from) ?? 0) + arc.weight;
          dist.set(arc.to, value);
          parent.set(arc.to, arc.from);
          changed = true;
          tracer.write(2);
          show(5, `Por ${edgeName(arc, true)}, a distância até ${arc.to} cai para ${value}.`, pass, arc);
        } else {
          show(4, `${edgeName(arc, true)} não melhora a distância até ${arc.to}.`, pass, arc);
        }
      }
      show(6, changed ? `Fim da passagem ${pass}: algo mudou, então vale repetir.` : `Fim da passagem ${pass}: nada mudou, as distâncias estabilizaram.`, pass);
    }

    const bad = changed ? arcs.find(relaxes) : undefined;
    const negativeCycle = bad !== undefined;
    const target = input.targetNode;
    if (!negativeCycle && Number.isFinite(dist.get(target))) {
      const walk: string[] = [target];
      while (walk[0] !== source && walk.length <= input.nodes.length) {
        const previous = parent.get(walk[0] ?? "");
        if (previous === undefined) break;
        walk.unshift(previous);
      }
      path = walk;
    }
    show(
      negativeCycle ? 7 : 8,
      negativeCycle
        ? `${edgeName(bad, true)} ainda melhora depois de V − 1 passagens: há um ciclo negativo, e não existe menor distância.`
        : path.length
          ? `Menor caminho até ${target}: ${path.join(" → ")}, com custo ${dist.get(target)}.`
          : `${target} não é alcançável a partir de ${source}.`,
      input.nodes.length - 1,
      bad
    );
    return {
      steps: tracer.steps,
      outcome: { kind: "distances-result", source, target, distances: distances(), path, negativeCycle },
    };
  },
};
