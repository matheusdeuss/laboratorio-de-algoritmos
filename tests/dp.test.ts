import test from "node:test";
import assert from "node:assert/strict";
import { dpAlgorithms } from "../lib/algorithms/dp";
import { fibonacciDpModule } from "../lib/algorithms/dp/fibonacci-dp";
import { knapsack01Module } from "../lib/algorithms/dp/knapsack-01";
import { lcsModule } from "../lib/algorithms/dp/lcs";
import { computeBenchmarkSeries, runAlgorithmSafely } from "../lib/runner";
import type {
  AlgorithmInput,
  AlgorithmModule,
  BenchmarkSeriesPoint,
  DpCellState,
  KnapsackItem,
} from "../lib/types";

function isSubsequence(sub: string, full: string): boolean {
  let subIdx = 0;
  for (let i = 0; i < full.length && subIdx < sub.length; i += 1) {
    if (full[i] === sub[subIdx]) {
      subIdx += 1;
    }
  }
  return subIdx === sub.length;
}

function collectStatesFromSteps(
  mod: AlgorithmModule,
  input: AlgorithmInput
): Set<DpCellState> {
  const seen = new Set<DpCellState>();
  const res = runAlgorithmSafely(mod, input);
  assert.equal(res.ok, true);
  if (res.ok) {
    for (const step of res.trace.steps) {
      assert.equal(step.visual.kind, "dp-table");
      if (step.visual.kind === "dp-table") {
        for (const row of step.visual.cells) {
          for (const cell of row) {
            seen.add(cell.state);
          }
        }
      }
    }
  }
  return seen;
}

function assertEveryStepValid(mod: AlgorithmModule, input: AlgorithmInput): void {
  const rawOutput = mod.run(input);
  assert.ok(rawOutput.steps.length > 0, `${mod.slug} deve gerar ao menos 1 passo`);

  for (const step of rawOutput.steps) {
    assert.ok(
      Number.isInteger(step.activeLine) &&
        step.activeLine >= 1 &&
        step.activeLine <= mod.pseudocode.length,
      `Linha ativa inválida ${step.activeLine} em ${mod.slug} (máx ${mod.pseudocode.length})`
    );
    assert.equal(step.visual.kind, "dp-table");
    if (step.visual.kind === "dp-table") {
      assert.equal(step.visual.cells.length, step.visual.rowHeaders.length);
      for (const row of step.visual.cells) {
        assert.equal(row.length, step.visual.colHeaders.length);
      }
      assert.ok(step.visual.summaryBadge && step.visual.summaryBadge.length > 0);
    }
  }

  const safe = runAlgorithmSafely(mod, input);
  assert.equal(safe.ok, true);
  if (safe.ok) {
    for (const step of safe.trace.steps) {
      assert.ok(
        step.activeLine >= 1 && step.activeLine <= mod.pseudocode.length
      );
      assert.equal(step.visual.kind, "dp-table");
    }
    const lastStep = safe.trace.steps[safe.trace.steps.length - 1];
    assert.ok(lastStep);
    if (lastStep && lastStep.visual.kind === "dp-table") {
      const hasOptimal = lastStep.visual.cells.some((row) =>
        row.some((cell) => cell.state === "optimal")
      );
      assert.equal(
        hasOptimal,
        true,
        `Passo final de ${mod.slug} deve destacar células ótimas ("optimal")`
      );
    }
  }
}

test("barrel dpAlgorithms exporta os 3 módulos isolados na ordem esperada", () => {
  assert.equal(dpAlgorithms.length, 3);
  assert.deepEqual(
    dpAlgorithms.map((m) => m.slug),
    ["fibonacci-dp", "knapsack-01", "lcs"]
  );
  assert.deepEqual(
    dpAlgorithms.map((m) => m.name),
    [
      "Fibonacci (Tabulação DP)",
      "Mochila 0/1 (Knapsack)",
      "Maior Subsequência Comum (LCS)",
    ]
  );
  assert.deepEqual(
    dpAlgorithms.map((m) => m.inputKind),
    ["dp-fib", "dp-knapsack", "dp-lcs"]
  );
});

test("Fibonacci DP calcula n=0, n=1, n=10, n=20 e n=30 com tabela 1D completa", () => {
  const cases: readonly { readonly n: number; readonly expected: number }[] = [
    { n: 0, expected: 0 },
    { n: 1, expected: 1 },
    { n: 10, expected: 55 },
    { n: 20, expected: 6765 },
    { n: 30, expected: 832040 },
  ];

  for (const { n, expected } of cases) {
    const input: AlgorithmInput = { kind: "dp-fib", n };
    assertEveryStepValid(fibonacciDpModule, input);

    const res = runAlgorithmSafely(fibonacciDpModule, input);
    assert.equal(res.ok, true);
    if (res.ok) {
      assert.equal(res.trace.outcome.kind, "dp-fib-result");
      if (res.trace.outcome.kind === "dp-fib-result") {
        assert.equal(res.trace.outcome.n, n);
        assert.equal(res.trace.outcome.value, expected);
      }

      const lastStep = res.trace.steps[res.trace.steps.length - 1];
      assert.ok(lastStep && lastStep.visual.kind === "dp-table");
      if (lastStep && lastStep.visual.kind === "dp-table") {
        assert.equal(lastStep.visual.cells.length, 1);
        assert.equal(lastStep.visual.colHeaders.length, n + 1);
        assert.equal(lastStep.visual.colHeaders[0], "F(0)");
        assert.equal(lastStep.visual.colHeaders[n], `F(${n})`);
      }
    }
  }

  const statesFor10 = collectStatesFromSteps(fibonacciDpModule, {
    kind: "dp-fib",
    n: 10,
  });
  assert.equal(statesFor10.has("dependency"), true);
  assert.equal(statesFor10.has("computing"), true);
  assert.equal(statesFor10.has("computed"), true);
  assert.equal(statesFor10.has("optimal"), true);
});

test("Mochila 0/1 vence armadilha gulosa (ótimo 20) e trata capacidade zero e itens vazios", () => {
  const greedyTrapItems: readonly KnapsackItem[] = [
    { name: "Servidor", weight: 9, value: 16 },
    { name: "SSD", weight: 5, value: 10 },
    { name: "RAM", weight: 5, value: 10 },
  ];
  const trapInput: AlgorithmInput = {
    kind: "dp-knapsack",
    capacity: 10,
    items: greedyTrapItems,
  };

  assertEveryStepValid(knapsack01Module, trapInput);

  const trapRes = runAlgorithmSafely(knapsack01Module, trapInput);
  assert.equal(trapRes.ok, true);
  if (trapRes.ok) {
    assert.equal(trapRes.trace.outcome.kind, "dp-knapsack-result");
    if (trapRes.trace.outcome.kind === "dp-knapsack-result") {
      assert.equal(trapRes.trace.outcome.maxValue, 20);
      assert.ok(trapRes.trace.outcome.totalWeight <= 10);
      assert.equal(trapRes.trace.outcome.totalWeight, 10);
      assert.deepEqual(trapRes.trace.outcome.selectedItems, ["SSD", "RAM"]);
    }

    const lastStep = trapRes.trace.steps[trapRes.trace.steps.length - 1];
    assert.ok(lastStep && lastStep.visual.kind === "dp-table");
    if (lastStep && lastStep.visual.kind === "dp-table") {
      assert.equal(lastStep.visual.cells.length, greedyTrapItems.length + 1);
      assert.equal(lastStep.visual.colHeaders.length, 11);
    }
  }

  const seenTrapStates = collectStatesFromSteps(knapsack01Module, trapInput);
  assert.equal(seenTrapStates.has("dependency"), true);
  assert.equal(seenTrapStates.has("computing"), true);
  assert.equal(seenTrapStates.has("computed"), true);
  assert.equal(seenTrapStates.has("optimal"), true);

  // Zero capacity edge case
  const zeroCapInput: AlgorithmInput = {
    kind: "dp-knapsack",
    capacity: 0,
    items: greedyTrapItems,
  };
  assertEveryStepValid(knapsack01Module, zeroCapInput);
  const zeroCapRes = runAlgorithmSafely(knapsack01Module, zeroCapInput);
  assert.equal(zeroCapRes.ok, true);
  if (zeroCapRes.ok && zeroCapRes.trace.outcome.kind === "dp-knapsack-result") {
    assert.equal(zeroCapRes.trace.outcome.maxValue, 0);
    assert.equal(zeroCapRes.trace.outcome.totalWeight, 0);
    assert.deepEqual(zeroCapRes.trace.outcome.selectedItems, []);
  }

  // Empty items edge case
  const emptyItemsInput: AlgorithmInput = {
    kind: "dp-knapsack",
    capacity: 8,
    items: [],
  };
  assertEveryStepValid(knapsack01Module, emptyItemsInput);
  const emptyItemsRes = runAlgorithmSafely(knapsack01Module, emptyItemsInput);
  assert.equal(emptyItemsRes.ok, true);
  if (
    emptyItemsRes.ok &&
    emptyItemsRes.trace.outcome.kind === "dp-knapsack-result"
  ) {
    assert.equal(emptyItemsRes.trace.outcome.maxValue, 0);
    assert.equal(emptyItemsRes.trace.outcome.totalWeight, 0);
    assert.deepEqual(emptyItemsRes.trace.outcome.selectedItems, []);
  }

  // Verify preset coverage including greedy trap preset
  const hasGreedyPreset = knapsack01Module.presets.some(
    (p) =>
      p.input.kind === "dp-knapsack" &&
      p.input.capacity === 10 &&
      p.label.toLowerCase().includes("armadilha")
  );
  assert.equal(hasGreedyPreset, true);
});

test("LCS reconstrói subsequência válida de tamanho 4 em ABCBDAB × BDCABA e trata vazias/disjuntas", () => {
  const classicInput: AlgorithmInput = {
    kind: "dp-lcs",
    textA: "ABCBDAB",
    textB: "BDCABA",
  };
  assertEveryStepValid(lcsModule, classicInput);

  const classicRes = runAlgorithmSafely(lcsModule, classicInput);
  assert.equal(classicRes.ok, true);
  if (classicRes.ok) {
    assert.equal(classicRes.trace.outcome.kind, "dp-lcs-result");
    if (classicRes.trace.outcome.kind === "dp-lcs-result") {
      const { length, subsequence } = classicRes.trace.outcome;
      assert.equal(length, 4);
      assert.equal(subsequence.length, 4);
      assert.equal(isSubsequence(subsequence, "ABCBDAB"), true);
      assert.equal(isSubsequence(subsequence, "BDCABA"), true);
    }

    const lastStep = classicRes.trace.steps[classicRes.trace.steps.length - 1];
    assert.ok(lastStep && lastStep.visual.kind === "dp-table");
    if (lastStep && lastStep.visual.kind === "dp-table") {
      assert.equal(lastStep.visual.cells.length, "ABCBDAB".length + 1);
      assert.equal(lastStep.visual.colHeaders.length, "BDCABA".length + 1);
    }
  }

  const seenLcsStates = collectStatesFromSteps(lcsModule, classicInput);
  assert.equal(seenLcsStates.has("dependency"), true);
  assert.equal(seenLcsStates.has("computing"), true);
  assert.equal(seenLcsStates.has("computed"), true);
  assert.equal(seenLcsStates.has("optimal"), true);

  // Empty string cases
  const emptyCases: readonly AlgorithmInput[] = [
    { kind: "dp-lcs", textA: "", textB: "BDCABA" },
    { kind: "dp-lcs", textA: "ABCBDAB", textB: "" },
    { kind: "dp-lcs", textA: "", textB: "" },
  ];
  for (const emptyInput of emptyCases) {
    assertEveryStepValid(lcsModule, emptyInput);
    const res = runAlgorithmSafely(lcsModule, emptyInput);
    assert.equal(res.ok, true);
    if (res.ok && res.trace.outcome.kind === "dp-lcs-result") {
      assert.equal(res.trace.outcome.length, 0);
      assert.equal(res.trace.outcome.subsequence, "");
    }
  }

  // Disjoint strings case
  const disjointInput: AlgorithmInput = {
    kind: "dp-lcs",
    textA: "ABCD",
    textB: "XYZ",
  };
  assertEveryStepValid(lcsModule, disjointInput);
  const disjointRes = runAlgorithmSafely(lcsModule, disjointInput);
  assert.equal(disjointRes.ok, true);
  if (disjointRes.ok && disjointRes.trace.outcome.kind === "dp-lcs-result") {
    assert.equal(disjointRes.trace.outcome.length, 0);
    assert.equal(disjointRes.trace.outcome.subsequence, "");
  }
});

test("Imutabilidade profunda com Object.freeze e validade de presets em todos os módulos DP", () => {
  const frozenFib: AlgorithmInput = Object.freeze({ kind: "dp-fib", n: 9 });
  assert.equal(runAlgorithmSafely(fibonacciDpModule, frozenFib).ok, true);
  fibonacciDpModule.run(frozenFib);

  const frozenItems: readonly KnapsackItem[] = Object.freeze([
    Object.freeze({ name: "Câmera", weight: 3, value: 10 }),
    Object.freeze({ name: "Lente", weight: 2, value: 8 }),
  ]);
  const frozenKnapsack: AlgorithmInput = Object.freeze({
    kind: "dp-knapsack",
    capacity: 5,
    items: frozenItems,
  });
  assert.equal(runAlgorithmSafely(knapsack01Module, frozenKnapsack).ok, true);
  knapsack01Module.run(frozenKnapsack);
  assert.equal(frozenItems.length, 2);
  assert.equal(frozenItems[0]?.weight, 3);

  const frozenLcs: AlgorithmInput = Object.freeze({
    kind: "dp-lcs",
    textA: "AGGTAB",
    textB: "GXTXAYB",
  });
  assert.equal(runAlgorithmSafely(lcsModule, frozenLcs).ok, true);
  lcsModule.run(frozenLcs);

  for (const mod of dpAlgorithms) {
    for (const preset of mod.presets) {
      assertEveryStepValid(mod, preset.input);
    }
  }
});

test("Séries de benchmark dos 3 módulos DP crescem de forma estritamente monotônica", () => {
  const series = computeBenchmarkSeries(dpAlgorithms);
  assert.equal(series.length, 3);

  for (const mod of dpAlgorithms) {
    const found = series.find((s) => s.slug === mod.slug);
    assert.ok(found, `Série ausente para ${mod.slug}`);
    if (found) {
      assert.equal(found.points.length, mod.benchmarkSizes.length);
      for (let i = 1; i < found.points.length; i += 1) {
        const prev: BenchmarkSeriesPoint | undefined = found.points[i - 1];
        const curr: BenchmarkSeriesPoint | undefined = found.points[i];
        if (!prev || !curr) {
          assert.fail(`Ponto de benchmark ausente no índice ${i} de ${mod.slug}`);
        }
        assert.ok(
          curr.size > prev.size,
          `Tamanhos de benchmark devem crescer em ${mod.slug}`
        );
        assert.ok(
          curr.operations > prev.operations,
          `Operações devem crescer monotonicamente em ${mod.slug}: size ${prev.size} (${prev.operations}) -> size ${curr.size} (${curr.operations})`
        );
      }
    }
  }
});
