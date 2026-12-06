import type { AlgorithmModule, GraphNodeState } from "../../types";
import { adjacency, benchmarkGraph, createTracer, expectInput, graphVisual, presetGraph, stableSort, type GraphInput } from "../shared";

export const COLORING_PRESETS: AlgorithmModule["presets"] = [
  {
    id: "caminho",
    label: "Um caminho em má ordem",
    description: "Colorir primeiro as pontas custa uma cor a mais.",
    input: presetGraph({ A: [12, 50], D: [88, 50], B: [38, 50], C: [62, 50] }, "A-B B-C C-D"),
  },
  {
    id: "coroa",
    label: "Grafo bipartido que engana",
    description: "Duas cores bastam, mas a ordem pode exigir três.",
    input: presetGraph({ A: [20, 14], B: [80, 14], C: [20, 48], D: [80, 48], E: [20, 82], F: [80, 82] }, "A-D A-F C-B C-F E-B E-D"),
  },
  {
    id: "roda",
    label: "Roda com cinco pontas",
    description: "Um ciclo ímpar com centro precisa de quatro cores.",
    input: presetGraph({ A: [50, 48], B: [50, 8], C: [86, 36], D: [72, 86], E: [28, 86], F: [14, 36] }, "A-B A-C A-D A-E A-F B-C C-D D-E E-F F-B"),
  },
];

/** Os dois algoritmos só diferem na ordem em que os vértices são coloridos. */
export function runColoring(input: GraphInput, byDegree: boolean) {
  const graph: GraphInput = { ...input, directed: false, weighted: false };
  const tracer = createTracer();
  const neighbors = adjacency(graph);
  const degree = (id: string): number => neighbors.get(id)?.length ?? 0;
  const baseOrder = graph.nodes.map((node) => node.id);
  const order = byDegree
    ? stableSort(baseOrder, (a, b) => {
        tracer.compare();
        return degree(b) - degree(a);
      })
    : baseOrder;
  const colors = new Map<string, number>();

  const show = (line: number, narration: string, current = "", trying = -1): void => {
    const states: Record<string, GraphNodeState> = {};
    if (current) states[current] = "current";
    tracer.push(
      line,
      narration,
      { vértice: current || "—", cor: trying < 0 ? "—" : trying + 1 },
      graphVisual(graph, {
        nodeStates: states,
        nodeColors: Object.fromEntries(graph.nodes.map((node) => [node.id, colors.get(node.id) ?? null])),
        nodeLabels: Object.fromEntries(
          graph.nodes.map((node) => {
            const color = colors.get(node.id);
            return [node.id, color === undefined ? `grau ${degree(node.id)}` : `cor ${color + 1}`];
          })
        ),
        frontier: order.filter((id) => !colors.has(id)),
        frontierLabel: "Ainda sem cor",
        summaryBadge: `cores usadas: ${new Set(colors.values()).size}`,
        legend: [{ cor: "amarelo", texto: "sem cor, em análise" }],
      })
    );
  };

  const clashes = (id: string, color: number): boolean =>
    (neighbors.get(id) ?? []).some((next) => {
      tracer.compare();
      return colors.get(next.id) === color;
    });
  const paint = (id: string, color: number): void => {
    colors.set(id, color);
    tracer.write();
  };

  if (byDegree) {
    show(1, `Ordem por grau, do maior para o menor: ${order.join(", ")}.`);
    for (let color = 0; colors.size < order.length; color += 1) {
      show(2, `Começa a cor ${color + 1}.`, "", color);
      for (const id of order) {
        if (colors.has(id)) continue;
        if (clashes(id, color)) {
          show(3, `${id} tem vizinho com a cor ${color + 1}: fica para depois.`, id, color);
        } else {
          paint(id, color);
          show(4, `${id} não tem vizinho com a cor ${color + 1}: recebe essa cor.`, id, color);
        }
      }
    }
  } else {
    show(1, `Os vértices serão coloridos na ordem em que aparecem: ${order.join(", ")}.`);
    for (const id of order) {
      let color = 0;
      show(2, `Escolhendo a cor de ${id}.`, id, color);
      while (clashes(id, color)) {
        show(3, `A cor ${color + 1} já está em um vizinho de ${id}.`, id, color);
        color += 1;
      }
      paint(id, color);
      show(4, `${id} recebe a cor ${color + 1}, a primeira livre.`, id, color);
    }
  }
  const count = new Set(colors.values()).size;
  show(5, `Grafo colorido com ${count} cor(es). Isso nem sempre é o número cromático, o menor possível.`);
  return {
    steps: tracer.steps,
    outcome: { kind: "coloring-result" as const, colors: Object.fromEntries(colors), count },
  };
}

export function coloringModule(
  byDegree: boolean,
  meta: Pick<AlgorithmModule, "slug" | "name" | "summary" | "invariant" | "complexity" | "pseudocode">
): AlgorithmModule {
  return {
    ...meta,
    category: "ordem",
    status: "pronto",
    disciplines: ["grafos"],
    inputKind: "graph",
    graphEditor: { start: false, target: false },
    presets: COLORING_PRESETS,
    benchmarkSizes: [4, 6, 8, 10, 12, 14],
    createBenchmarkInput: (size) => benchmarkGraph(size, { directed: false }),
    run: (raw) => runColoring(expectInput(raw, "graph"), byDegree),
  };
}
