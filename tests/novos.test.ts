import { LESSON_IDEAS } from "../lib/catalog";
import test from "node:test";
import assert from "node:assert/strict";
import { classesDeCrescimento, executarLaco, LOOP_EXAMPLES, resolverRecorrencia } from "../lib/analise";
import { getArenaProblems } from "../lib/arena";
import { getCatalog, TRACKS } from "../lib/catalog";
import { parseActivitiesInput, parseCoinsInput, parseGraphInput } from "../lib/inputParser";
import { applyLessonFields, getLessonFields } from "../lib/lesson";
import { bipartition } from "../lib/algorithms/fluxo/emparelhamento-bipartido";
import { benchmarkGraph, circleNodes, seeded, stableSort, vertexName, type GraphInput } from "../lib/algorithms/shared";
import { getAlgorithmBySlug, getAllAlgorithms } from "../lib/registry";
import { computeBenchmarkSeries, MAX_TRACE_STEPS, runAlgorithmSafely } from "../lib/runner";
import type { AlgorithmInput, AlgorithmOutcome, GraphEdge } from "../lib/types";

function run<K extends AlgorithmOutcome["kind"]>(slug: string, input: AlgorithmInput, kind: K) {
  const mod = getAlgorithmBySlug(slug);
  assert.ok(mod, slug);
  const result = runAlgorithmSafely(mod, input);
  assert.ok(result.ok, result.ok ? "" : result.error);
  assert.equal(result.trace.outcome.kind, kind);
  return result.trace.outcome as Extract<AlgorithmOutcome, { kind: K }>;
}

function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object") {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

function randomGraph(seed: number, directed: boolean, minWeight = 1): GraphInput {
  const random = seeded(seed * 7919 + 13);
  const n = 2 + random(5);
  const ids = Array.from({ length: n }, (_, i) => vertexName(i));
  const edges: GraphEdge[] = [];
  for (let i = 0; i < n; i += 1) {
    for (let j = directed ? 0 : i + 1; j < n; j += 1) {
      if (i !== j && random(100) < 45) {
        edges.push({ from: ids[i] ?? "", to: ids[j] ?? "", weight: minWeight + random(12) });
      }
    }
  }
  return { kind: "graph", nodes: circleNodes(ids), edges, directed, weighted: true, startNode: ids[0] ?? "", targetNode: ids[n - 1] ?? "" };
}

const SEEDS = Array.from({ length: 80 }, (_, i) => i + 1);

test("todo módulo pronto roda em todos os exemplos com passos coerentes e sem mutar a entrada", () => {
  assert.equal(getAllAlgorithms().length, 27);
  for (const mod of getAllAlgorithms()) {
    for (const preset of mod.presets) {
      const result = runAlgorithmSafely(mod, deepFreeze(structuredClone(preset.input)));
      assert.ok(result.ok, `${mod.slug}/${preset.id}: ${result.ok ? "" : result.error}`);
      const direct = mod.run(deepFreeze(structuredClone(preset.input)));
      let previous = 0;
      for (const step of direct.steps) {
        assert.ok(step.activeLine >= 1 && step.activeLine <= mod.pseudocode.length, `${mod.slug} linha ${step.activeLine}`);
        assert.ok(step.metrics.totalOperations >= previous);
        previous = step.metrics.totalOperations;
      }
      assert.ok(direct.steps.length <= MAX_TRACE_STEPS);
    }
    assert.equal(computeBenchmarkSeries([mod])[0]?.points.length, mod.benchmarkSizes.length, mod.slug);
  }
});

test("catálogo: critérios de pronto do briefing e Arena só com módulos prontos", () => {
  const ready = (trilha: string) => getCatalog({ apenasProntos: true }).filter((e) => e.trilhas.some((t) => t === trilha)).length;
  assert.ok(ready("gulosos") >= 3);
  assert.ok(ready("arvores") >= 3);
  assert.ok(ready("ordem") >= 3);
  assert.equal(getCatalog().length, 32);
  assert.equal(new Set(getCatalog().map((e) => e.slug)).size, 32);
  assert.equal(TRACKS.length, 9);
  for (const problem of getArenaProblems()) {
    const [a, b] = problem.slugs.map((slug) => getAlgorithmBySlug(slug));
    assert.equal(a?.inputKind, b?.inputKind, problem.id);
    for (const preset of a?.presets ?? []) {
      assert.ok(b && runAlgorithmSafely(b, preset.input).ok || problem.id.startsWith("caminho"), `${problem.id}/${preset.id}`);
    }
  }
});

test("MaxMin: as quatro versões acertam e fazem o número de comparações da teoria", () => {
  const mod = getAlgorithmBySlug("maxmin");
  assert.ok(mod);
  for (const seed of SEEDS) {
    const random = seeded(seed);
    const n = 1 + random(16);
    const values = Array.from({ length: n }, () => random(41) - 20);
    for (const version of [1, 2, 3, 4] as const) {
      const out = mod.run({ kind: "maxmin", values, version });
      assert.deepEqual(out.outcome, { kind: "maxmin-result", max: Math.max(...values), min: Math.min(...values) });
      const comparisons = out.steps.at(-1)?.metrics.comparisons ?? -1;
      if (version === 1) assert.equal(comparisons, 2 * (n - 1));
      if (version === 2) assert.ok(comparisons >= n - 1 && comparisons <= 2 * (n - 1));
      if (version === 3) assert.equal(comparisons, Math.ceil((3 * n) / 2) - 2 < 0 ? 0 : Math.ceil((3 * n) / 2) - 2);
      if (version === 4 && (n & (n - 1)) === 0 && n > 1) assert.equal(comparisons, (3 * n) / 2 - 2);
    }
  }
});

function fewestCoins(coins: readonly number[], amount: number): number {
  if (amount === 0) return 0;
  return Math.min(Infinity, ...coins.filter((c) => c <= amount).map((c) => 1 + fewestCoins(coins, amount - c)));
}

test("troco mínimo bate com força bruta; guloso nunca vence o ótimo", () => {
  for (const seed of SEEDS) {
    const random = seeded(seed * 3);
    const coins = [...new Set(Array.from({ length: 1 + random(3) }, () => 1 + random(7)))];
    const amount = random(14);
    const input = { kind: "coins", coins, amount } as const;
    const dp = run("troco-minimo", input, "coins-result");
    const best = fewestCoins(coins, amount);
    assert.equal(dp.possible, Number.isFinite(best));
    if (dp.possible) {
      assert.equal(dp.used.length, best);
      assert.equal(dp.used.reduce((a, b) => a + b, 0), amount);
    }
    const greedy = run("troco-guloso", input, "coins-result");
    if (greedy.possible) assert.ok(greedy.used.length >= best);
  }
  assert.equal(run("troco-guloso", { kind: "coins", coins: [1, 3, 4], amount: 6 }, "coins-result").used.length, 3);
  assert.equal(run("troco-minimo", { kind: "coins", coins: [1, 3, 4], amount: 6 }, "coins-result").used.length, 2);
});

test("seleção de atividades é ótima", () => {
  for (const seed of SEEDS) {
    const random = seeded(seed * 5);
    const activities = Array.from({ length: 1 + random(8) }, (_, i) => {
      const start = random(18);
      return { name: `T${i}`, start, end: start + 1 + random(6) };
    });
    let best = 0;
    for (let mask = 0; mask < 1 << activities.length; mask += 1) {
      const chosen = activities.filter((_, i) => mask & (1 << i));
      if (chosen.every((a, i) => chosen.every((b, j) => i === j || a.end <= b.start || b.end <= a.start))) best = Math.max(best, chosen.length);
    }
    const out = run("selecao-atividades", { kind: "activities", activities }, "selection-result");
    assert.equal(out.selected.length, best);
  }
});

test("mochila fracionária é ótima", () => {
  for (const seed of SEEDS) {
    const random = seeded(seed * 11);
    const capacity = random(15);
    const items = Array.from({ length: 1 + random(5) }, (_, i) => ({ name: `I${i}`, weight: 1 + random(6), value: random(30) }));
    /* ótimo: cada item vira unidades de 1 kg e as mais valiosas entram primeiro */
    const units = items.flatMap((item) => Array.from({ length: item.weight }, () => item.value / item.weight)).sort((a, b) => b - a);
    const best = units.slice(0, capacity).reduce((a, b) => a + b, 0);
    const out = run("mochila-fracionaria", { kind: "dp-knapsack", capacity, items }, "fraction-result");
    assert.ok(Math.abs(out.totalValue - best) < 1e-9);
    assert.ok(out.totalWeight <= capacity);
  }
});

test("Prim e Kruskal dão o mesmo custo de floresta mínima", () => {
  for (const seed of SEEDS) {
    const graph = randomGraph(seed, false);
    const prim = run("prim", graph, "tree-result");
    const kruskal = run("kruskal", graph, "tree-result");
    assert.equal(prim.totalCost, kruskal.totalCost, `seed ${seed}`);
    assert.equal(prim.edges.length, kruskal.edges.length);
    assert.equal(prim.spanning, kruskal.spanning);
  }
});

test("Dijkstra, Bellman-Ford e Floyd-Warshall dão as mesmas distâncias", () => {
  for (const seed of SEEDS) {
    const graph = randomGraph(seed, seed % 2 === 0);
    const bellman = run("bellman-ford", graph, "distances-result");
    const floyd = run("floyd-warshall", graph, "all-pairs-result");
    const row = floyd.matrix[floyd.ids.indexOf(graph.startNode)];
    for (const node of graph.nodes) {
      assert.equal(bellman.distances[node.id], row?.[floyd.ids.indexOf(node.id)], `seed ${seed} ${node.id}`);
      const dijkstra = run("dijkstra", { ...graph, targetNode: node.id }, "graph-result");
      assert.equal(dijkstra.totalCost, bellman.distances[node.id], `seed ${seed} dijkstra ${node.id}`);
    }
  }
});

test("pesos negativos: Bellman-Ford e Floyd-Warshall concordam, inclusive em ciclo negativo", () => {
  for (const seed of SEEDS) {
    const graph = randomGraph(seed, true, -3);
    const floyd = run("floyd-warshall", graph, "all-pairs-result");
    for (const node of graph.nodes) {
      const bellman = run("bellman-ford", { ...graph, startNode: node.id }, "distances-result");
      if (bellman.negativeCycle) assert.ok(floyd.negativeCycle, `seed ${seed}`);
      if (!floyd.negativeCycle) {
        assert.equal(bellman.negativeCycle, false);
        assert.deepEqual(floyd.ids.map((id) => bellman.distances[id]), floyd.matrix[floyd.ids.indexOf(node.id)]);
      }
    }
  }
});

test("ordenação topológica: Kahn e DFS respeitam todas as arestas ou acusam ciclo", () => {
  for (const seed of SEEDS) {
    const base = randomGraph(seed, true);
    const dag = seed % 2 === 0;
    const graph = { ...base, edges: dag ? base.edges.filter((e) => e.from < e.to) : base.edges };
    const out = run("ordenacao-topologica", graph, "topological-result");
    if (dag) assert.equal(out.hasCycle, false);
    if (out.hasCycle) continue;
    for (const order of [out.kahn, out.dfs]) {
      assert.equal(new Set(order).size, graph.nodes.length);
      for (const edge of graph.edges) assert.ok(order.indexOf(edge.from) < order.indexOf(edge.to), `seed ${seed}`);
    }
  }
  const preset = getAlgorithmBySlug("ordenacao-topologica")?.presets[0];
  assert.ok(preset);
  const diverge = run("ordenacao-topologica", preset.input, "topological-result");
  assert.notDeepEqual(diverge.kahn, diverge.dfs);
});

test("colorações nunca repetem cor entre vizinhos", () => {
  for (const seed of SEEDS) {
    const graph = randomGraph(seed, false);
    for (const slug of ["coloracao-gulosa", "welsh-powell"]) {
      const out = run(slug, graph, "coloring-result");
      assert.equal(Object.keys(out.colors).length, graph.nodes.length);
      for (const edge of graph.edges) assert.notEqual(out.colors[edge.from], out.colors[edge.to]);
    }
  }
  const path = getAlgorithmBySlug("welsh-powell")?.presets[0];
  assert.ok(path);
  assert.equal(run("coloracao-gulosa", path.input, "coloring-result").count, 3);
  assert.equal(run("welsh-powell", path.input, "coloring-result").count, 2);
});

test("fluxo máximo é igual ao corte mínimo nos dois algoritmos", () => {
  for (const seed of SEEDS) {
    const graph = randomGraph(seed, true);
    let minCut = Infinity;
    const others = graph.nodes.map((n) => n.id).filter((id) => id !== graph.startNode && id !== graph.targetNode);
    for (let mask = 0; mask < 1 << others.length; mask += 1) {
      const side = new Set([graph.startNode, ...others.filter((_, i) => mask & (1 << i))]);
      minCut = Math.min(minCut, graph.edges.filter((e) => side.has(e.from) && !side.has(e.to)).reduce((a, e) => a + e.weight, 0));
    }
    for (const slug of ["ford-fulkerson", "edmonds-karp"]) {
      const out = run(slug, graph, "flow-result");
      assert.equal(out.value, minCut, `${slug} seed ${seed}`);
      for (const edge of graph.edges) {
        const flow = out.flows[`${edge.from}->${edge.to}`] ?? 0;
        assert.ok(flow >= 0);
      }
    }
  }
});

test("emparelhamento bipartido bate com força bruta e recusa ciclo ímpar", () => {
  for (const seed of SEEDS) {
    const random = seeded(seed * 23);
    const left = ["A", "B", "C", "D"].slice(0, 1 + random(4));
    const right = ["P", "Q", "R", "S"].slice(0, 1 + random(4));
    const edges = left.flatMap((from) => right.filter(() => random(100) < 45).map((to) => ({ from, to, weight: 1 })));
    const graph: GraphInput = { kind: "graph", nodes: circleNodes([...left, ...right]), edges, directed: false, weighted: false, startNode: "A", targetNode: "P" };
    assert.ok(bipartition(graph));
    let best = 0;
    for (let mask = 0; mask < 1 << edges.length; mask += 1) {
      const used = edges.filter((_, i) => mask & (1 << i)).flatMap((e) => [e.from, e.to]);
      if (new Set(used).size === used.length) best = Math.max(best, used.length / 2);
    }
    assert.equal(run("emparelhamento-bipartido", graph, "matching-result").pairs.length, best, `seed ${seed}`);
  }
  const odd = { ...benchmarkGraph(3, { directed: false }), edges: [{ from: "A", to: "B", weight: 1 }, { from: "B", to: "C", weight: 1 }, { from: "A", to: "C", weight: 1 }] };
  const mod = getAlgorithmBySlug("emparelhamento-bipartido");
  assert.ok(mod);
  const result = runAlgorithmSafely(mod, odd);
  assert.equal(result.ok, false);
});

test("entradas digitadas: grafo, moedas e atividades são validadas na borda", () => {
  const mod = getAlgorithmBySlug("kruskal");
  const base = mod?.presets[0]?.input;
  assert.ok(mod?.graphEditor && base?.kind === "graph");
  const same = applyLessonFields(base, Object.fromEntries(getLessonFields(base, mod.graphEditor).map((f) => [f.id, f.valor])), mod.graphEditor);
  assert.ok(same.ok);
  assert.deepEqual(same.value, base);
  for (const bad of ["", "A-A:1", "A-B", "A-B:-2", "A-B:100", "A-B:1, B-A:2", "?"]) {
    assert.equal(parseGraphInput(base, bad, mod.graphEditor).ok, false, bad);
  }
  assert.equal(parseGraphInput(base, "a-b:3, c", mod.graphEditor).ok, true);
  for (const [coins, amount] of [["", "5"], ["0", "5"], ["1,x", "5"], ["1", "41"], ["1", "-1"]] as const) {
    assert.equal(parseCoinsInput(coins, amount).ok, false);
  }
  for (const bad of ["A:4-1", "A:1-25", "A", "A:1-2,".repeat(11)]) assert.equal(parseActivitiesInput(bad).ok, false, bad);
});

test("Análise: laços contados batem com a fórmula e recorrências conhecidas", () => {
  for (const example of LOOP_EXAMPLES) {
    for (const n of [1, 2, 7, 16, 64]) assert.equal(executarLaco(example, n), example.contar(n), example.id);
  }
  const answer = (a: number, b: number, c: number, k = 0) => resolverRecorrencia({ tipo: "dividir", a, b, c, k })?.resposta;
  assert.equal(answer(2, 2, 1), "Θ(n log n)");
  assert.equal(answer(1, 2, 0), "Θ(log n)");
  assert.equal(answer(4, 2, 1), "Θ(n²)");
  assert.equal(answer(2, 2, 2), "Θ(n²)");
  assert.equal(answer(7, 2, 2), "Θ(n^(log₂ 7))");
  assert.equal(resolverRecorrencia({ tipo: "diminuir", a: 1, c: 1 })?.resposta, "Θ(n²)");
  assert.equal(resolverRecorrencia({ tipo: "diminuir", a: 2, c: 0 })?.resposta, "Θ(2ⁿ)");
  assert.equal(resolverRecorrencia({ tipo: "dividir", a: 0, b: 2, c: 1, k: 0 }), null);
  assert.equal(classesDeCrescimento(10)[3]?.operacoes, 1024);
});

test("aula recusa vetor vazio com mensagem", () => {
  for (const slug of ["bubble-sort", "linear-search", "maxmin"]) {
    const mod = getAlgorithmBySlug(slug)!;
    const result = applyLessonFields(mod.presets[0]!.input, { lista: "  ", alvo: "1" });
    assert.equal(result.ok, false);
  }
});

test("toda aula pronta tem a etapa Ideia escrita", () => {
  const semIdeia = getAllAlgorithms()
    .filter((mod) => mod.status === "pronto" && !LESSON_IDEAS[mod.slug])
    .map((mod) => mod.slug);
  assert.deepEqual(semIdeia, []);
});

test("deterministic operation counts for algorithms that sort internally (F7)", () => {
  const expected: ReadonlyArray<{
    readonly slug: string;
    readonly preset: string;
    readonly comparisons: number;
    readonly writes: number;
    readonly totalOperations: number;
  }> = [
    { slug: "selecao-atividades", preset: "salas", comparisons: 20, writes: 8, totalOperations: 28 },
    { slug: "selecao-atividades", preset: "longa", comparisons: 12, writes: 8, totalOperations: 20 },
    { slug: "selecao-atividades", preset: "curta", comparisons: 5, writes: 4, totalOperations: 9 },
    { slug: "mochila-fracionaria", preset: "classico", comparisons: 5, writes: 6, totalOperations: 11 },
    { slug: "mochila-fracionaria", preset: "guloso-01", comparisons: 5, writes: 4, totalOperations: 9 },
    { slug: "mochila-fracionaria", preset: "folga", comparisons: 6, writes: 6, totalOperations: 12 },
    { slug: "kruskal", preset: "bairros", comparisons: 22, writes: 10, totalOperations: 32 },
    { slug: "kruskal", preset: "empates", comparisons: 20, writes: 10, totalOperations: 30 },
    { slug: "kruskal", preset: "duas-ilhas", comparisons: 16, writes: 8, totalOperations: 24 },
    { slug: "welsh-powell", preset: "caminho", comparisons: 13, writes: 4, totalOperations: 17 },
    { slug: "welsh-powell", preset: "coroa", comparisons: 27, writes: 6, totalOperations: 33 },
    { slug: "welsh-powell", preset: "roda", comparisons: 41, writes: 6, totalOperations: 47 },
  ];

  const tied = [
    { key: 2, id: "a" },
    { key: 1, id: "b" },
    { key: 2, id: "c" },
    { key: 1, id: "d" },
  ];
  assert.deepEqual(
    stableSort(tied, (x, y) => x.key - y.key).map((item) => item.id),
    ["b", "d", "a", "c"]
  );

  for (const item of expected) {
    const mod = getAlgorithmBySlug(item.slug);
    assert.ok(mod, item.slug);
    const preset = mod.presets.find((p) => p.id === item.preset);
    assert.ok(preset, `${item.slug}/${item.preset}`);
    const out = mod.run(preset.input);
    const metrics = out.steps.at(-1)?.metrics;
    assert.deepEqual(
      metrics,
      {
        comparisons: item.comparisons,
        writes: item.writes,
        totalOperations: item.totalOperations,
      },
      `${item.slug}/${item.preset}`
    );
  }
});
