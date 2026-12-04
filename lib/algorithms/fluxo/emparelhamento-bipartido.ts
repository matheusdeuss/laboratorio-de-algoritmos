import type { AlgorithmModule, GraphEdgeState, GraphNodeState } from "../../types";
import { adjacency, circleNodes, createTracer, edgeKey, expectInput, graphVisual, presetGraph, seeded, vertexName, type GraphInput } from "../shared";

const SIDES = { A: [20, 12], B: [20, 40], C: [20, 68], D: [20, 90], P: [80, 12], Q: [80, 40], R: [80, 68], S: [80, 90] } as const;

/** Separa o grafo em dois lados; devolve null quando há ciclo ímpar. */
export function bipartition(input: GraphInput): ReadonlyMap<string, 0 | 1> | null {
  const neighbors = adjacency({ ...input, directed: false });
  const side = new Map<string, 0 | 1>();
  for (const node of input.nodes) {
    if (side.has(node.id)) continue;
    side.set(node.id, 0);
    const pending = [node.id];
    while (pending.length) {
      const u = pending.pop() ?? "";
      for (const next of neighbors.get(u) ?? []) {
        const wanted = side.get(u) === 0 ? 1 : 0;
        if (!side.has(next.id)) {
          side.set(next.id, wanted);
          pending.push(next.id);
        } else if (side.get(next.id) !== wanted) return null;
      }
    }
  }
  return side;
}

export const emparelhamentoBipartidoModule: AlgorithmModule = {
  slug: "emparelhamento-bipartido",
  name: "Emparelhamento bipartido",
  category: "fluxo",
  status: "pronto",
  disciplines: ["grafos"],
  inputKind: "graph",
  graphEditor: { start: false, target: false },
  summary: "Forma o maior número de pares e desfaz escolhas com caminhos aumentantes.",
  invariant: "Cada vértice participa de no máximo um par.",
  complexity: { best: "O(E)", average: "O(V · E)", worst: "O(V · E)", space: "O(V)" },
  pseudocode: [
    "separar os vértices em dois lados",
    "para cada vértice u do primeiro lado faça",
    "  procurar um caminho aumentante a partir de u",
    "    parceiro livre: formar o par",
    "    parceiro ocupado: tentar mudar o par dele",
    "  se não houver caminho, u fica sem par",
    "retornar os pares",
  ],
  presets: [
    { id: "perfeito", label: "Professores e disciplinas", description: "Todos conseguem um par, depois de trocas.", input: presetGraph(SIDES, "A-P A-Q B-P C-Q C-R D-R D-S") },
    { id: "sem-perfeito", label: "Sem solução perfeita", description: "Três professores querem as mesmas duas disciplinas.", input: presetGraph(SIDES, "A-P A-Q B-P B-Q C-P C-Q D-R D-S") },
  ],
  benchmarkSizes: [4, 6, 8, 10, 12, 14],
  createBenchmarkInput(size) {
    const half = Math.max(1, Math.floor(size / 2));
    const left = Array.from({ length: half }, (_, i) => vertexName(i));
    const right = Array.from({ length: half }, (_, i) => vertexName(half + i));
    const random = seeded(size * 41);
    const edges = left.flatMap((from, i) => [
      { from, to: right[i] ?? "", weight: 1 },
      { from, to: right[(i + 1 + random(half)) % half] ?? "", weight: 1 },
    ]);
    return { kind: "graph", nodes: circleNodes([...left, ...right]), edges, directed: false, weighted: false, startNode: left[0] ?? "", targetNode: right[0] ?? "" };
  },
  run(raw) {
    const input: GraphInput = { ...expectInput(raw, "graph"), directed: false, weighted: false };
    const side = bipartition(input);
    if (!side) throw new Error("O grafo não é bipartido: há um ciclo com número ímpar de arestas.");
    const tracer = createTracer();
    const neighbors = adjacency(input);
    const match = new Map<string, string>();
    const left = input.nodes.filter((node) => side.get(node.id) === 0 && (neighbors.get(node.id)?.length ?? 0) > 0).map((node) => node.id);

    const show = (line: number, narration: string, path: readonly string[] = [], current = ""): void => {
      const edgeStates: Record<string, GraphEdgeState> = {};
      const nodeStates: Record<string, GraphNodeState> = {};
      for (const edge of input.edges) {
        if (match.get(edge.from) === edge.to) edgeStates[edgeKey(edge.from, edge.to)] = "path";
      }
      for (const id of match.keys()) nodeStates[id] = "visited";
      for (let i = 1; i < path.length; i += 1) {
        edgeStates[edgeKey(path[i - 1] ?? "", path[i] ?? "")] = "active";
        edgeStates[edgeKey(path[i] ?? "", path[i - 1] ?? "")] = "active";
      }
      if (current) nodeStates[current] = "current";
      tracer.push(
        line,
        narration,
        { pares: match.size / 2 },
        graphVisual(input, {
          nodeStates,
          edgeStates,
          path: [...path],
          summaryBadge: `pares formados: ${match.size / 2}`,
          legend: [
            { cor: "amarelo", texto: "caminho em teste" },
            { cor: "verde", texto: "par formado" },
            { cor: "cinza", texto: "já tem par" },
          ],
        })
      );
    };

    show(1, `Primeiro lado: ${left.join(", ") || "vazio"}. Cada um procura um par do outro lado.`);
    for (const root of left) {
      const seen = new Set<string>();
      const augment = (u: string, path: readonly string[]): boolean => {
        for (const next of neighbors.get(u) ?? []) {
          tracer.compare();
          if (seen.has(next.id)) continue;
          seen.add(next.id);
          const holder = match.get(next.id);
          const extended = [...path, next.id];
          if (holder === undefined) {
            show(4, `${next.id} está livre: o caminho ${extended.join(" → ")} aumenta o número de pares.`, extended, next.id);
          } else {
            show(5, `${next.id} já está com ${holder}. Será que ${holder} consegue outro par?`, [...extended, holder], holder);
            if (!augment(holder, [...extended, holder])) continue;
          }
          match.set(u, next.id);
          match.set(next.id, u);
          tracer.write();
          return true;
        }
        return false;
      };
      show(3, `Procurando um par para ${root}.`, [], root);
      if (augment(root, [root])) show(4, `Pares atualizados: ${root} ficou com ${match.get(root)}.`);
      else show(6, `Não há caminho aumentante a partir de ${root}: fica sem par.`, [], root);
    }
    const pairs = [...match].filter(([a]) => side.get(a) === 0).map(([a, b]) => [a, b] as const);
    const perfect = input.nodes.length > 0 && match.size === input.nodes.length;
    show(7, `Máximo de ${pairs.length} par(es). ${perfect ? "O emparelhamento é perfeito." : "Alguém ficou sem par."}`);
    return { steps: tracer.steps, outcome: { kind: "matching-result", pairs, perfect } };
  },
};
