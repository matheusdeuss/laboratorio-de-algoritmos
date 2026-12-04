import type { AlgorithmModule, GraphEdgeState, GraphNodeState } from "../../types";
import { benchmarkGraph, createTracer, edgeKey, expectInput, graphVisual, presetGraph, type GraphInput } from "../shared";

const NETWORK = { S: [10, 48], A: [36, 16], B: [36, 80], C: [66, 16], D: [66, 80], T: [90, 48] } as const;
const OPTIONS = { directed: true, weighted: true, start: "S", target: "T" };

export const FLOW_PRESETS: AlgorithmModule["presets"] = [
  { id: "rede", label: "Rede de seis pontos", description: "Vários caminhos disputam as mesmas ligações.", input: presetGraph(NETWORK, "S>A:10 S>B:8 A>C:5 A>B:4 B>D:9 C>T:8 D>C:6 D>T:7", OPTIONS) },
  { id: "volta", label: "É preciso desfazer", description: "O primeiro caminho atrapalha e o fluxo precisa voltar.", input: presetGraph({ S: [10, 48], A: [50, 16], B: [50, 80], T: [90, 48] }, "S>A:6 A>B:6 S>B:6 A>T:6 B>T:6", OPTIONS) },
  { id: "gargalo", label: "Um gargalo no meio", description: "Uma ligação limita tudo.", input: presetGraph(NETWORK, "S>A:9 S>B:9 A>C:2 B>C:1 C>T:9 C>D:4 D>T:4", OPTIONS) },
];

interface Arc {
  readonly key: string;
  readonly from: string;
  readonly to: string;
  readonly forward: boolean;
}

/** Ford-Fulkerson com busca em profundidade; com busca em largura vira Edmonds-Karp. */
export function runMaxFlow(input: GraphInput, breadthFirst: boolean) {
  const graph: GraphInput = { ...input, directed: true, weighted: true };
  const tracer = createTracer();
  const source = graph.startNode;
  const sink = graph.targetNode;
  const capacity = new Map<string, number>();
  for (const edge of graph.edges) {
    const key = edgeKey(edge.from, edge.to);
    capacity.set(key, (capacity.get(key) ?? 0) + Math.max(0, edge.weight));
  }
  const flow = new Map<string, number>([...capacity.keys()].map((key) => [key, 0]));
  const residual = (arc: Arc): number =>
    arc.forward ? (capacity.get(arc.key) ?? 0) - (flow.get(arc.key) ?? 0) : (flow.get(arc.key) ?? 0);
  const arcs = new Map<string, Arc[]>(graph.nodes.map((node) => [node.id, []]));
  for (const edge of graph.edges) {
    const key = edgeKey(edge.from, edge.to);
    arcs.get(edge.from)?.push({ key, from: edge.from, to: edge.to, forward: true });
    arcs.get(edge.to)?.push({ key, from: edge.to, to: edge.from, forward: false });
  }
  let value = 0;

  const show = (line: number, narration: string, path: readonly Arc[], reached: ReadonlySet<string> = new Set()): void => {
    const edgeStates: Record<string, GraphEdgeState> = {};
    for (const [key, cap] of capacity) {
      if (cap > 0 && flow.get(key) === cap) edgeStates[key] = "saturated";
      else if ((flow.get(key) ?? 0) > 0) edgeStates[key] = "relaxed";
    }
    for (const arc of path) edgeStates[arc.key] = arc.forward ? "active" : "residual";
    const nodeStates: Record<string, GraphNodeState> = {};
    for (const id of reached) nodeStates[id] = "visited";
    for (const arc of path) nodeStates[arc.to] = "current";
    nodeStates[source] = "start";
    nodeStates[sink] = "target";
    tracer.push(
      line,
      narration,
      { fluxo: value },
      graphVisual(graph, {
        nodeStates,
        edgeStates,
        capacities: Object.fromEntries(capacity),
        flows: Object.fromEntries(flow),
        path: path.length ? [source, ...path.map((arc) => arc.to)] : [],
        summaryBadge: `fluxo total: ${value}`,
        legend: [
          { cor: "amarelo", texto: "caminho com folga" },
          { cor: "azul", texto: "com fluxo" },
          { cor: "rosa", texto: "saturada" },
          { cor: "lilas", texto: "devolvendo fluxo" },
        ],
      })
    );
  };

  const search = (): { path: Arc[] | null; reached: Set<string> } => {
    const reached = new Set([source]);
    const via = new Map<string, Arc>();
    const pending = [source];
    while (pending.length && !reached.has(sink)) {
      const u = (breadthFirst ? pending.shift() : pending.pop()) ?? "";
      const list = arcs.get(u) ?? [];
      for (const arc of breadthFirst ? list : [...list].reverse()) {
        tracer.compare();
        if (!reached.has(arc.to) && residual(arc) > 0) {
          reached.add(arc.to);
          via.set(arc.to, arc);
          pending.push(arc.to);
        }
      }
    }
    if (!reached.has(sink)) return { path: null, reached };
    const path: Arc[] = [];
    for (let at = sink; at !== source; ) {
      const arc = via.get(at);
      if (!arc) return { path: null, reached };
      path.unshift(arc);
      at = arc.from;
    }
    return { path, reached };
  };

  show(1, "Todo o fluxo começa em zero. Cada ligação mostra fluxo/capacidade.", []);
  let sourceSide = new Set([source]);
  const valid = source !== sink && arcs.has(source) && arcs.has(sink);
  for (let round = 1; valid && round <= 200; round += 1) {
    const { path, reached } = search();
    if (!path) {
      sourceSide = reached;
      break;
    }
    const slack = Math.min(...path.map(residual));
    const names = [source, ...path.map((arc) => arc.to)].join(" → ");
    show(3, `Caminho ${round}: ${names}. A menor folga nele é ${slack}.`, path, reached);
    for (const arc of path) {
      flow.set(arc.key, (flow.get(arc.key) ?? 0) + (arc.forward ? slack : -slack));
      tracer.write();
    }
    value += slack;
    tracer.write();
    show(4, `Envia ${slack} por esse caminho${path.some((arc) => !arc.forward) ? ", devolvendo parte do que já tinha sido enviado" : ""}. Fluxo total: ${value}.`, path, reached);
  }
  show(5, valid ? `Não há mais caminho com folga: o fluxo máximo é ${value}. Os vértices marcados formam o lado da origem no corte mínimo.` : "Escolha origem e destino diferentes.", [], sourceSide);
  return {
    steps: tracer.steps,
    outcome: { kind: "flow-result" as const, value, flows: Object.fromEntries(flow), sourceSide: [...sourceSide] },
  };
}

export function maxFlowModule(
  breadthFirst: boolean,
  meta: Pick<AlgorithmModule, "slug" | "name" | "summary" | "complexity" | "pseudocode">
): AlgorithmModule {
  return {
    ...meta,
    category: "fluxo",
    status: "pronto",
    disciplines: ["grafos"],
    inputKind: "graph",
    graphEditor: { start: true, target: true },
    invariant: "Nenhuma ligação passa da capacidade e, fora origem e destino, tudo o que entra em um vértice sai dele.",
    presets: FLOW_PRESETS,
    benchmarkSizes: [4, 6, 8, 10, 12, 14],
    createBenchmarkInput: (size) => benchmarkGraph(size, { directed: true }),
    run: (raw) => runMaxFlow(expectInput(raw, "graph"), breadthFirst),
  };
}
