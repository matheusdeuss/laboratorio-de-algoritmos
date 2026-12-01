import test from "node:test";
import assert from "node:assert/strict";
import {
  bubbleSortModule,
  mergeSortModule,
  quickSortModule,
  sortingAlgorithms,
} from "../lib/algorithms/sorting";
import { computeBenchmarkSeries, runAlgorithmSafely } from "../lib/runner";
import type { AlgorithmInput, AlgorithmModule } from "../lib/types";

function expectedSorted(values: readonly number[]): number[] {
  return [...values].sort((a, b) => a - b);
}

function assertValidSortingRun(
  mod: AlgorithmModule,
  rawValues: readonly number[],
  label: string
): void {
  const frozenValues = Object.freeze([...rawValues]);
  const frozenInput: AlgorithmInput = Object.freeze({
    kind: "sorting",
    values: frozenValues,
  });

  // Verify raw module run directly (unclamped activeLine + direct immutability)
  const rawOutput = mod.run(frozenInput);
  assert.ok(
    rawOutput.steps.length >= 1,
    `${mod.name} (${label}): deve emitir ao menos 1 passo`
  );
  for (let idx = 0; idx < rawOutput.steps.length; idx += 1) {
    const rawStep = rawOutput.steps[idx];
    assert.ok(rawStep !== undefined);
    assert.ok(
      Number.isInteger(rawStep.activeLine) &&
        rawStep.activeLine >= 1 &&
        rawStep.activeLine <= mod.pseudocode.length,
      `${mod.name} (${label}): passo ${idx} com activeLine=${rawStep.activeLine} fora de 1..${mod.pseudocode.length}`
    );
  }

  // Verify via runAlgorithmSafely
  const safeResult = runAlgorithmSafely(mod, frozenInput);
  assert.equal(
    safeResult.ok,
    true,
    `${mod.name} (${label}): runAlgorithmSafely falhou`
  );
  if (!safeResult.ok) {
    return;
  }

  // Input must remain completely untouched
  assert.deepEqual(frozenValues, rawValues);

  const { steps, outcome } = safeResult.trace;
  assert.ok(steps.length >= 1);

  let prevComparisons = 0;
  let prevWrites = 0;

  for (let idx = 0; idx < steps.length; idx += 1) {
    const step = steps[idx];
    assert.ok(step !== undefined);
    assert.ok(
      step.activeLine >= 1 && step.activeLine <= mod.pseudocode.length,
      `${mod.name} (${label}): activeLine inválida no passo ${idx}`
    );
    assert.ok(
      step.narration.trim().length > 0,
      `${mod.name} (${label}): narração vazia no passo ${idx}`
    );
    assert.equal(
      step.metrics.totalOperations,
      step.metrics.comparisons + step.metrics.writes,
      `${mod.name} (${label}): totalOperations inconsistente no passo ${idx}`
    );
    assert.ok(step.metrics.comparisons >= prevComparisons);
    assert.ok(step.metrics.writes >= prevWrites);
    prevComparisons = step.metrics.comparisons;
    prevWrites = step.metrics.writes;

    assert.equal(step.visual.kind, "bars");
    if (step.visual.kind === "bars") {
      assert.equal(step.visual.values.length, rawValues.length);
      assert.equal(step.visual.states.length, rawValues.length);
    }
  }

  const sorted = expectedSorted(rawValues);
  assert.equal(outcome.kind, "sorted");
  if (outcome.kind === "sorted") {
    assert.deepEqual(outcome.values, sorted);
  }

  const lastStep = steps[steps.length - 1];
  assert.ok(lastStep !== undefined);
  assert.equal(lastStep.visual.kind, "bars");
  if (lastStep.visual.kind === "bars") {
    assert.deepEqual(lastStep.visual.values, sorted);
    assert.deepEqual(
      lastStep.visual.states,
      sorted.map(() => "sorted")
    );
  }
}

test("catálogo de ordenação expõe Bubble Sort, Merge Sort e Quick Sort com metadados completos", () => {
  assert.equal(sortingAlgorithms.length, 3);
  assert.deepEqual(
    sortingAlgorithms.map((m) => m.slug),
    ["bubble-sort", "merge-sort", "quick-sort"]
  );
  assert.deepEqual(
    sortingAlgorithms.map((m) => m.name),
    ["Bubble Sort", "Merge Sort", "Quick Sort"]
  );

  for (const mod of sortingAlgorithms) {
    assert.equal(mod.category, "sorting");
    assert.equal(mod.inputKind, "sorting");
    assert.equal(mod.presets.length, 4);
    assert.deepEqual(mod.benchmarkSizes, [4, 8, 12, 16, 24, 32]);
  }
});

test("todos os algoritmos de ordenação lidam com vazio, unitário, duplicatas, negativos, ordem inversa e imutabilidade", () => {
  const cases: readonly { readonly label: string; readonly values: readonly number[] }[] = [
    { label: "vazio", values: [] },
    { label: "unitário", values: [42] },
    { label: "duplicatas e negativos", values: [5, -2, 5, 0, -2] },
    { label: "apenas negativos", values: [-15, -3, -42, -3, -1, -28] },
    { label: "ordem inversa", values: [30, 22, 14, 7, 0, -8, -19] },
  ];

  for (const mod of sortingAlgorithms) {
    for (const testCase of cases) {
      assertValidSortingRun(mod, testCase.values, testCase.label);
    }

    for (const preset of mod.presets) {
      assert.equal(preset.input.kind, "sorting");
      if (preset.input.kind === "sorting") {
        assertValidSortingRun(mod, preset.input.values, `preset:${preset.id}`);
      }
    }
  }
});

test("benchmark em tamanho 32 comprova custo quadrático do Bubble Sort frente a Merge Sort e Quick Sort O(n log n)", () => {
  const size = 32;

  const bubbleRes = runAlgorithmSafely(
    bubbleSortModule,
    bubbleSortModule.createBenchmarkInput(size)
  );
  const mergeRes = runAlgorithmSafely(
    mergeSortModule,
    mergeSortModule.createBenchmarkInput(size)
  );
  const quickRes = runAlgorithmSafely(
    quickSortModule,
    quickSortModule.createBenchmarkInput(size)
  );

  assert.equal(bubbleRes.ok, true);
  assert.equal(mergeRes.ok, true);
  assert.equal(quickRes.ok, true);

  if (bubbleRes.ok && mergeRes.ok && quickRes.ok) {
    assert.ok(
      bubbleRes.trace.totalOperations > mergeRes.trace.totalOperations,
      `Esperado Bubble Sort (${bubbleRes.trace.totalOperations}) > Merge Sort (${mergeRes.trace.totalOperations}) em n=${size}`
    );
    assert.ok(
      bubbleRes.trace.totalOperations > quickRes.trace.totalOperations,
      `Esperado Bubble Sort (${bubbleRes.trace.totalOperations}) > Quick Sort (${quickRes.trace.totalOperations}) em n=${size}`
    );

    const expected = Array.from({ length: size }, (_, idx) => idx + 1);
    if (bubbleRes.trace.outcome.kind === "sorted") {
      assert.deepEqual(bubbleRes.trace.outcome.values, expected);
    }
    if (mergeRes.trace.outcome.kind === "sorted") {
      assert.deepEqual(mergeRes.trace.outcome.values, expected);
    }
    if (quickRes.trace.outcome.kind === "sorted") {
      assert.deepEqual(quickRes.trace.outcome.values, expected);
    }
  }

  const series = computeBenchmarkSeries(sortingAlgorithms);
  assert.equal(series.length, 3);
  for (const item of series) {
    assert.equal(item.points.length, 6);
  }
});
