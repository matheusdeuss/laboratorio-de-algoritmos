import type { AlgorithmModule, GraphEdgeState, GraphNodeState, GraphVisualState } from "../../types";
import { adjacency, benchmarkGraph, createTracer, edgeKey, expectInput, graphVisual, presetGraph } from "../shared";

const COURSES = { A: [10, 24], B: [10, 76], C: [39, 24], D: [39, 76], E: [64, 50], F: [92, 50] } as const;
const DIRECTED = { directed: true };

export const ordenacaoTopologicaModule: AlgorithmModule = {
  slug: "ordenacao-topologica",
  name: "Ordenação Topológica",
  category: "ordem",
  status: "pronto",
  disciplines: ["grafos"],
  inputKind: "graph",
  graphEditor: { start: false, target: false },
  summary: "Ordena tarefas com dependências. Mostra Kahn e busca em profundidade lado a lado.",
  invariant: "Um vértice só entra na ordem quando a posição dele respeita todas as arestas que o ligam aos já ordenados.",
  complexity: { best: "O(V + E)", average: "O(V + E)", worst: "O(V + E)", space: "O(V)" },
  pseudocode: [
    "Kahn: contar as arestas que entram em cada vértice",
    "Kahn: colocar na fila quem tem contagem 0",
    "Kahn: retirar u da fila, pôr na ordem e descontar os vizinhos",
    "DFS: visitar cada vértice ainda não visitado",
    "DFS: descer pelos vizinhos não visitados",
    "DFS: vizinho que ainda está na pilha indica ciclo",
    "DFS: ao terminar u, pôr u no começo da ordem",
    "comparar as duas ordens",
  ],
  presets: [
    { id: "materias", label: "Pré-requisitos de matérias", description: "Kahn e DFS chegam a ordens diferentes.", input: presetGraph(COURSES, "A>C B>C B>D C>E D>E E>F", DIRECTED) },
    { id: "fila", label: "Uma fila obrigatória", description: "Só existe uma ordem possível.", input: presetGraph(COURSES, "A>B B>C C>D D>E E>F", DIRECTED) },
    { id: "ciclo", label: "Dependência circular", description: "Com ciclo, nenhuma ordem serve.", input: presetGraph(COURSES, "A>C C>E E>D D>C B>D E>F", DIRECTED) },
  ],
  benchmarkSizes: [4, 6, 8, 10, 12, 14],
  createBenchmarkInput: (size) => benchmarkGraph(size, { directed: true }),
  run(raw) {
    const input = { ...expectInput(raw, "graph"), directed: true, weighted: false };
    const tracer = createTracer();
    const neighbors = adjacency(input);
    const kahn: string[] = [];
    const finished: string[] = [];
    const degree = new Map(input.nodes.map((node) => [node.id, 0]));
    const queue: string[] = [];
    const color = new Map<string, "stack" | "done">();
    const stack: string[] = [];
    const kahnEdges: Record<string, GraphEdgeState> = {};
    const dfsEdges: Record<string, GraphEdgeState> = {};
    let kahnCurrent = "";
    let dfsCurrent = "";
    let counted = false;

    const kahnVisual = (): GraphVisualState => {
      const states: Record<string, GraphNodeState> = {};
      for (const id of queue) states[id] = "frontier";
      for (const id of kahn) states[id] = "visited";
      if (kahnCurrent) states[kahnCurrent] = "current";
      return graphVisual(input, {
        nodeStates: states,
        edgeStates: kahnEdges,
        nodeLabels: counted ? Object.fromEntries(input.nodes.map((node) => [node.id, `entram ${degree.get(node.id)}`])) : {},
        frontier: [...queue],
        frontierLabel: "Fila",
        summaryBadge: `ordem: ${kahn.join(" ") || "—"}`,
      });
    };
    const dfsVisual = (): GraphVisualState => {
      const states: Record<string, GraphNodeState> = {};
      for (const id of stack) states[id] = "frontier";
      for (const id of finished) states[id] = "visited";
      if (dfsCurrent) states[dfsCurrent] = "current";
      return graphVisual(input, {
        nodeStates: states,
        edgeStates: dfsEdges,
        frontier: [...stack],
        frontierLabel: "Pilha",
        summaryBadge: `ordem: ${finished.join(" ") || "—"}`,
      });
    };
    const show = (line: number, narration: string): void => {
      tracer.push(
        line,
        narration,
        { Kahn: kahn.join(" ") || "—", DFS: finished.join(" ") || "—" },
        {
          kind: "duo",
          panels: [
            { title: "Kahn", visual: kahnVisual() },
            { title: "Busca em Profundidade", visual: dfsVisual() },
          ],
        }
      );
    };

    for (const list of neighbors.values()) {
      for (const next of list) {
        degree.set(next.id, (degree.get(next.id) ?? 0) + 1);
        tracer.write();
      }
    }
    counted = true;
    show(1, "Kahn começa contando quantas arestas entram em cada vértice.");
    for (const node of input.nodes) {
      tracer.compare();
      if (degree.get(node.id) === 0) {
        queue.push(node.id);
        tracer.write();
      }
    }
    show(2, queue.length ? `Sem dependências pendentes: ${queue.join(", ")}.` : "Todo vértice depende de alguém: a fila começa vazia.");
    while (queue.length) {
      const u = queue.shift() ?? "";
      kahnCurrent = u;
      kahn.push(u);
      tracer.write();
      for (const next of neighbors.get(u) ?? []) {
        const value = (degree.get(next.id) ?? 0) - 1;
        degree.set(next.id, value);
        kahnEdges[edgeKey(u, next.id)] = "tree";
        tracer.write();
        tracer.compare();
        if (value === 0) {
          queue.push(next.id);
          tracer.write();
        }
      }
      show(3, `Kahn põe ${u} na ordem e desconta as arestas que saem dele.`);
    }
    kahnCurrent = "";

    let cycle = false;
    const visit = (u: string): void => {
      color.set(u, "stack");
      stack.push(u);
      dfsCurrent = u;
      tracer.write();
      show(5, `DFS entra em ${u} e o guarda na pilha.`);
      for (const next of neighbors.get(u) ?? []) {
        tracer.compare();
        const mark = color.get(next.id);
        if (mark === "stack") {
          cycle = true;
          dfsEdges[edgeKey(u, next.id)] = "saturated";
          dfsCurrent = u;
          show(6, `${next.id} ainda está na pilha: ${u} → ${next.id} fecha um ciclo.`);
        } else if (mark === undefined) {
          dfsEdges[edgeKey(u, next.id)] = "tree";
          visit(next.id);
        }
      }
      stack.pop();
      color.set(u, "done");
      finished.unshift(u);
      dfsCurrent = u;
      tracer.write();
      show(7, `DFS terminou ${u}: ele vai para o começo da ordem.`);
    };
    for (const node of input.nodes) {
      tracer.compare();
      if (!color.has(node.id)) {
        show(4, `DFS começa uma nova visita em ${node.id}.`);
        visit(node.id);
      }
    }
    dfsCurrent = "";

    const order = cycle ? [] : finished;
    show(
      8,
      cycle
        ? `Há ciclo: Kahn só ordenou ${kahn.length} de ${input.nodes.length} vértices e a DFS achou uma volta. Não existe ordem topológica.`
        : kahn.join() === order.join()
          ? `As duas estratégias deram a mesma ordem: ${kahn.join(", ")}.`
          : `As ordens são diferentes e as duas valem. Kahn: ${kahn.join(", ")}. DFS: ${order.join(", ")}.`
    );
    return {
      steps: tracer.steps,
      outcome: { kind: "topological-result", hasCycle: cycle, kahn: cycle ? [] : kahn, dfs: [...order] },
    };
  },
};
