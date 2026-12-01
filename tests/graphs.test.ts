import test from "node:test";
import assert from "node:assert/strict";
import {
  bfsModule,
  dfsModule,
  dijkstraModule,
  graphAlgorithms,
} from "../lib/algorithms/graphs";
import { computeBenchmarkSeries, runAlgorithmSafely } from "../lib/runner";
import type { AlgorithmInput, GraphEdge, GraphNode } from "../lib/types";

function deepFreezeGraphInput(
  input: Extract<AlgorithmInput, { readonly kind: "graph" }>
): Extract<AlgorithmInput, { readonly kind: "graph" }> {
  const frozenNodes: readonly GraphNode[] = Object.freeze(
    input.nodes.map((node) => Object.freeze({ ...node }))
  );
  const frozenEdges: readonly GraphEdge[] = Object.freeze(
    input.edges.map((edge) => Object.freeze({ ...edge }))
  );
  const frozen: Extract<AlgorithmInput, { readonly kind: "graph" }> =
    Object.freeze({
      kind: "graph",
      nodes: frozenNodes,
      edges: frozenEdges,
      directed: input.directed,
      weighted: input.weighted,
      startNode: input.startNode,
      targetNode: input.targetNode,
    });
  return frozen;
}

function hasEdgeInGraph(
  edges: readonly GraphEdge[],
  directed: boolean,
  u: string,
  v: string
): boolean {
  return edges.some(
    (e) =>
      (e.from === u && e.to === v) || (!directed && e.from === v && e.to === u)
  );
}

test("Catálogo de grafos expõe exatamente BFS, DFS e Dijkstra com presets ricos em pt-BR", () => {
  assert.equal(graphAlgorithms.length, 3);
  assert.deepEqual(
    graphAlgorithms.map((m) => [m.slug, m.name]),
    [
      ["bfs", "Busca em Largura (BFS)"],
      ["dfs", "Busca em Profundidade (DFS)"],
      ["dijkstra", "Algoritmo de Dijkstra"],
    ]
  );

  for (const mod of graphAlgorithms) {
    assert.equal(mod.category, "graphs");
    assert.equal(mod.inputKind, "graph");
    assert.ok(
      mod.presets.length >= 3,
      `${mod.slug} deve possuir ao menos 3 presets`
    );
    assert.deepEqual(mod.benchmarkSizes, [6, 10, 16, 24, 36]);

    const disconnectedPreset = mod.presets.find(
      (p) => p.label === "Grafo desconexo (sem caminho)"
    );
    assert.ok(
      disconnectedPreset,
      `${mod.slug} deve incluir o preset "Grafo desconexo (sem caminho)"`
    );

    for (const preset of mod.presets) {
      const rawOutput = mod.run(preset.input);
      assert.ok(rawOutput.steps.length > 0);
      for (const step of rawOutput.steps) {
        assert.ok(
          Number.isInteger(step.activeLine) &&
            step.activeLine >= 1 &&
            step.activeLine <= mod.pseudocode.length,
          `activeLine fora da faixa em ${mod.slug} (${preset.id}): ${step.activeLine}`
        );
      }

      const safe = runAlgorithmSafely(mod, preset.input);
      assert.equal(safe.ok, true);
      if (safe.ok) {
        for (const step of safe.trace.steps) {
          assert.ok(
            step.activeLine >= 1 && step.activeLine <= mod.pseudocode.length
          );
        }
      }
    }
  }
});

test("BFS, DFS e Dijkstra encontram caminho válido em grafos conexos, direcionados e cíclicos", () => {
  const cyclicGraph: Extract<AlgorithmInput, { readonly kind: "graph" }> = {
    kind: "graph",
    directed: true,
    weighted: true,
    startNode: "A",
    targetNode: "F",
    nodes: [
      { id: "A", label: "A", x: 12, y: 50 },
      { id: "B", label: "B", x: 35, y: 20 },
      { id: "C", label: "C", x: 35, y: 80 },
      { id: "D", label: "D", x: 62, y: 20 },
      { id: "E", label: "E", x: 62, y: 80 },
      { id: "F", label: "F", x: 88, y: 50 },
    ],
    edges: [
      { from: "A", to: "B", weight: 2 },
      { from: "B", to: "A", weight: 1 },
      { from: "A", to: "C", weight: 7 },
      { from: "B", to: "D", weight: 3 },
      { from: "D", to: "C", weight: 1 },
      { from: "C", to: "E", weight: 2 },
      { from: "E", to: "B", weight: 1 },
      { from: "D", to: "F", weight: 6 },
      { from: "E", to: "F", weight: 1 },
    ],
  };

  const expectedFrontierLabels: Readonly<Record<string, string>> = {
    bfs: "Fila (FIFO)",
    dfs: "Pilha (DFS)",
    dijkstra: "Fila de Prioridade",
  };

  for (const mod of graphAlgorithms) {
    const res = runAlgorithmSafely(mod, cyclicGraph);
    assert.equal(res.ok, true);
    if (!res.ok) continue;

    assert.equal(res.trace.outcome.kind, "graph-result");
    if (res.trace.outcome.kind !== "graph-result") continue;

    const { reachable, path, visitOrder, totalCost } = res.trace.outcome;
    assert.equal(reachable, true);
    assert.equal(path[0], "A");
    assert.equal(path[path.length - 1], "F");
    assert.ok(visitOrder.includes("A"));
    assert.ok(visitOrder.includes("F"));
    assert.ok(totalCost !== null && totalCost > 0);

    for (let i = 0; i + 1 < path.length; i += 1) {
      const u = path[i];
      const v = path[i + 1];
      assert.ok(u !== undefined && v !== undefined);
      assert.equal(
        hasEdgeInGraph(cyclicGraph.edges, cyclicGraph.directed, u, v),
        true,
        `Aresta inválida ${u}->${v} reconstruída por ${mod.slug}`
      );
    }

    const lastStep = res.trace.steps[res.trace.steps.length - 1];
    assert.ok(lastStep && lastStep.visual.kind === "graph");
    if (lastStep && lastStep.visual.kind === "graph") {
      assert.equal(
        lastStep.visual.frontierLabel,
        expectedFrontierLabels[mod.slug]
      );
      assert.deepEqual(lastStep.visual.path, path);
      for (const nodeId of path) {
        assert.equal(lastStep.visual.nodeStates[nodeId], "path");
      }
      for (let i = 0; i + 1 < path.length; i += 1) {
        const u = path[i];
        const v = path[i + 1];
        if (u !== undefined && v !== undefined) {
          assert.equal(lastStep.visual.edgeStates[`${u}->${v}`], "path");
        }
      }
    }
  }

  // BFS must guarantee minimal hop count (3 hops: A -> B -> D -> F or A -> C -> E -> F)
  const bfsRes = runAlgorithmSafely(bfsModule, cyclicGraph);
  assert.equal(bfsRes.ok, true);
  if (bfsRes.ok && bfsRes.trace.outcome.kind === "graph-result") {
    assert.equal(bfsRes.trace.outcome.totalCost, 3);
    assert.equal(bfsRes.trace.outcome.path.length, 4);
  }

  // Dijkstra must find minimal weight path: A -> B (2) -> D (3) -> C (1) -> E (2) -> F (1) = 9
  const dijkstraRes = runAlgorithmSafely(dijkstraModule, cyclicGraph);
  assert.equal(dijkstraRes.ok, true);
  if (dijkstraRes.ok && dijkstraRes.trace.outcome.kind === "graph-result") {
    assert.equal(dijkstraRes.trace.outcome.totalCost, 9);
    assert.deepEqual(dijkstraRes.trace.outcome.path, ["A", "B", "D", "C", "E", "F"]);
  }
});

test("Dijkstra resolve o preset 'Atalho enganoso' com custo ótimo 6 contra rota direta de peso 18", () => {
  const deceptivePreset = dijkstraModule.presets.find(
    (p) => p.label === "Atalho enganoso"
  );
  assert.ok(deceptivePreset, "Preset 'Atalho enganoso' deve existir em Dijkstra");

  const dijkstraRes = runAlgorithmSafely(dijkstraModule, deceptivePreset.input);
  assert.equal(dijkstraRes.ok, true);
  if (dijkstraRes.ok && dijkstraRes.trace.outcome.kind === "graph-result") {
    assert.equal(dijkstraRes.trace.outcome.reachable, true);
    assert.equal(dijkstraRes.trace.outcome.totalCost, 6);
    assert.deepEqual(dijkstraRes.trace.outcome.path, ["A", "B", "C", "E"]);

    const sawRelaxed = dijkstraRes.trace.steps.some(
      (s) =>
        s.visual.kind === "graph" &&
        Object.values(s.visual.edgeStates).includes("relaxed")
    );
    const sawActive = dijkstraRes.trace.steps.some(
      (s) =>
        s.visual.kind === "graph" &&
        Object.values(s.visual.edgeStates).includes("active")
    );
    assert.equal(sawRelaxed, true, "Dijkstra deve animar arestas 'relaxed'");
    assert.equal(sawActive, true, "Dijkstra deve animar arestas 'active'");
  }

  // On the exact same graph, BFS optimizes hop count (2 hops: A -> D -> E) instead of weight
  const bfsOnDeceptive = runAlgorithmSafely(bfsModule, deceptivePreset.input);
  assert.equal(bfsOnDeceptive.ok, true);
  if (bfsOnDeceptive.ok && bfsOnDeceptive.trace.outcome.kind === "graph-result") {
    assert.equal(bfsOnDeceptive.trace.outcome.reachable, true);
    assert.equal(bfsOnDeceptive.trace.outcome.totalCost, 2);
    assert.deepEqual(bfsOnDeceptive.trace.outcome.path, ["A", "D", "E"]);
  }
});

test("Grafo desconexo retorna reachable: false, path: [] e totalCost: null nos 3 módulos", () => {
  for (const mod of graphAlgorithms) {
    const disconnectedPreset = mod.presets.find(
      (p) => p.label === "Grafo desconexo (sem caminho)"
    );
    assert.ok(disconnectedPreset);

    const res = runAlgorithmSafely(mod, disconnectedPreset.input);
    assert.equal(res.ok, true);
    if (res.ok && res.trace.outcome.kind === "graph-result") {
      assert.equal(res.trace.outcome.reachable, false);
      assert.deepEqual(res.trace.outcome.path, []);
      assert.equal(res.trace.outcome.totalCost, null);
      assert.ok(res.trace.outcome.visitOrder.includes("A"));
      assert.equal(res.trace.outcome.visitOrder.includes("F"), false);
    }
  }
});

test("Casos-limite: startNode === targetNode e grafo vazio (nodes: [])", () => {
  const sameEndpointGraph: Extract<AlgorithmInput, { readonly kind: "graph" }> = {
    kind: "graph",
    directed: false,
    weighted: true,
    startNode: "B",
    targetNode: "B",
    nodes: [
      { id: "A", label: "A", x: 20, y: 50 },
      { id: "B", label: "B", x: 50, y: 50 },
      { id: "C", label: "C", x: 80, y: 50 },
    ],
    edges: [
      { from: "A", to: "B", weight: 4 },
      { from: "B", to: "C", weight: 7 },
    ],
  };

  const emptyGraph: Extract<AlgorithmInput, { readonly kind: "graph" }> = {
    kind: "graph",
    directed: false,
    weighted: false,
    startNode: "A",
    targetNode: "B",
    nodes: [],
    edges: [],
  };

  for (const mod of graphAlgorithms) {
    const sameRes = runAlgorithmSafely(mod, sameEndpointGraph);
    assert.equal(sameRes.ok, true);
    if (sameRes.ok && sameRes.trace.outcome.kind === "graph-result") {
      assert.equal(sameRes.trace.outcome.reachable, true);
      assert.deepEqual(sameRes.trace.outcome.path, ["B"]);
      assert.equal(sameRes.trace.outcome.totalCost, 0);
    }

    const emptyRes = runAlgorithmSafely(mod, emptyGraph);
    assert.equal(emptyRes.ok, true);
    if (emptyRes.ok && emptyRes.trace.outcome.kind === "graph-result") {
      assert.equal(emptyRes.trace.outcome.reachable, false);
      assert.deepEqual(emptyRes.trace.outcome.visitOrder, []);
      assert.deepEqual(emptyRes.trace.outcome.path, []);
      assert.equal(emptyRes.trace.outcome.totalCost, null);
      assert.ok(emptyRes.trace.steps.length >= 1);
      for (const step of emptyRes.trace.steps) {
        assert.ok(
          step.activeLine >= 1 && step.activeLine <= mod.pseudocode.length
        );
      }
    }
  }
});

test("Imutabilidade estrita (Object.freeze profundo) e crescimento monotônico do benchmark", () => {
  const sampleGraph: Extract<AlgorithmInput, { readonly kind: "graph" }> = {
    kind: "graph",
    directed: false,
    weighted: true,
    startNode: "A",
    targetNode: "D",
    nodes: [
      { id: "A", label: "A", x: 15, y: 50 },
      { id: "B", label: "B", x: 45, y: 25 },
      { id: "C", label: "C", x: 45, y: 75 },
      { id: "D", label: "D", x: 85, y: 50 },
    ],
    edges: [
      { from: "A", to: "B", weight: 3 },
      { from: "A", to: "C", weight: 1 },
      { from: "C", to: "B", weight: 1 },
      { from: "B", to: "D", weight: 2 },
    ],
  };

  const frozen = deepFreezeGraphInput(sampleGraph);

  for (const mod of graphAlgorithms) {
    // Direct mod.run must also respect immutability without relying on runner cloning
    const directOut = mod.run(frozen);
    assert.ok(directOut.steps.length > 0);
    for (const step of directOut.steps) {
      assert.ok(
        step.activeLine >= 1 && step.activeLine <= mod.pseudocode.length
      );
    }

    const safeOut = runAlgorithmSafely(mod, frozen);
    assert.equal(safeOut.ok, true);
  }

  const series = computeBenchmarkSeries(graphAlgorithms);
  assert.equal(series.length, 3);

  for (const entry of series) {
    assert.deepEqual(
      entry.points.map((p) => p.size),
      [6, 10, 16, 24, 36]
    );
    for (let i = 1; i < entry.points.length; i += 1) {
      const prev = entry.points[i - 1];
      const curr = entry.points[i];
      assert.ok(prev && curr);
      assert.ok(
        curr.operations > prev.operations,
        `Operações de ${entry.slug} devem crescer monotonicamente: size ${prev.size} (${prev.operations}) -> size ${curr.size} (${curr.operations})`
      );
    }
  }
});
