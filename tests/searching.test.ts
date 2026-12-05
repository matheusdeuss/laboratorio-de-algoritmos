import test from "node:test";
import assert from "node:assert/strict";
import {
  searchingAlgorithms,
  linearSearchModule,
  binarySearchModule,
  jumpSearchModule,
} from "../lib/algorithms/searching";
import { computeBenchmarkSeries, runAlgorithmSafely } from "../lib/runner";
import { getAlgorithmsByCategory } from "../lib/registry";
import type { AlgorithmInput, AlgorithmModule } from "../lib/types";

const SORTED_NOTE = "Vetor ordenado automaticamente (pré-condição da busca)";

function assertValidSteps(mod: AlgorithmModule, input: AlgorithmInput): void {
  const rawOutput = mod.run(input);
  assert.ok(
    rawOutput.steps.length > 0,
    `${mod.slug} deve emitir pelo menos 1 passo bruto`
  );

  let previousOps = 0;
  for (const step of rawOutput.steps) {
    assert.ok(
      Number.isInteger(step.activeLine) &&
        step.activeLine >= 1 &&
        step.activeLine <= mod.pseudocode.length,
      `${mod.slug}: activeLine inválida (${step.activeLine}) fora de 1..${mod.pseudocode.length}`
    );
    assert.ok(
      step.narration.trim().length > 0,
      `${mod.slug}: narração vazia não permitida`
    );
    assert.equal(step.visual.kind, "search");
    if (step.visual.kind === "search") {
      assert.equal(step.visual.states.length, step.visual.values.length);
      for (const ptr of step.visual.pointers) {
        assert.ok(
          ptr.index >= 0 && ptr.index < step.visual.values.length,
          `${mod.slug}: ponteiro "${ptr.label}" fora dos limites (${ptr.index})`
        );
      }
    }
    assert.ok(
      step.metrics.totalOperations >= previousOps,
      `${mod.slug}: totalOperations não deve regredir`
    );
    previousOps = step.metrics.totalOperations;
  }

  const safeRes = runAlgorithmSafely(mod, input);
  assert.equal(safeRes.ok, true);
  if (safeRes.ok) {
    for (const step of safeRes.trace.steps) {
      assert.ok(
        step.activeLine >= 1 && step.activeLine <= mod.pseudocode.length
      );
    }
  }
}

test("Catálogo de busca registra exatamente os 3 módulos isolados com 4 presets em pt-BR", () => {
  assert.equal(searchingAlgorithms.length, 3);
  assert.deepEqual(
    searchingAlgorithms.map((m) => m.slug),
    ["linear-search", "binary-search", "jump-search"]
  );
  assert.deepEqual(
    searchingAlgorithms.map((m) => m.name),
    ["Busca Linear", "Busca Binária", "Busca por Saltos (Jump Search)"]
  );

  const fromRegistry = getAlgorithmsByCategory("searching").filter((m) => m.inputKind === "searching");
  assert.equal(fromRegistry.length, 3);

  for (const mod of searchingAlgorithms) {
    assert.equal(mod.presets.length, 4);
    assert.deepEqual(mod.benchmarkSizes, [8, 16, 32, 64, 128, 256]);
    for (const preset of mod.presets) {
      assertValidSteps(mod, preset.input);
    }
  }
});

test("Casos de borda: vetor vazio [] e 1 elemento (encontrado e ausente) em todos os 3 algoritmos", () => {
  for (const mod of searchingAlgorithms) {
    const emptyInput: AlgorithmInput = {
      kind: "searching",
      values: [],
      target: 10,
    };
    assertValidSteps(mod, emptyInput);
    const emptyRes = runAlgorithmSafely(mod, emptyInput);
    assert.equal(emptyRes.ok, true);
    if (emptyRes.ok && emptyRes.trace.outcome.kind === "search-result") {
      assert.equal(emptyRes.trace.outcome.found, false);
      assert.equal(emptyRes.trace.outcome.index, -1);
      assert.equal(emptyRes.trace.outcome.value, null);
      assert.deepEqual(emptyRes.trace.outcome.searchedArray, []);
    }

    const singleFoundInput: AlgorithmInput = {
      kind: "searching",
      values: [42],
      target: 42,
    };
    assertValidSteps(mod, singleFoundInput);
    const singleFound = runAlgorithmSafely(mod, singleFoundInput);
    assert.equal(singleFound.ok, true);
    if (singleFound.ok && singleFound.trace.outcome.kind === "search-result") {
      assert.equal(singleFound.trace.outcome.found, true);
      assert.equal(singleFound.trace.outcome.index, 0);
      assert.equal(singleFound.trace.outcome.value, 42);
      assert.deepEqual(singleFound.trace.outcome.searchedArray, [42]);
    }

    for (const missingTarget of [-5, 99]) {
      const singleMissingInput: AlgorithmInput = {
        kind: "searching",
        values: [42],
        target: missingTarget,
      };
      assertValidSteps(mod, singleMissingInput);
      const singleMissing = runAlgorithmSafely(mod, singleMissingInput);
      assert.equal(singleMissing.ok, true);
      if (
        singleMissing.ok &&
        singleMissing.trace.outcome.kind === "search-result"
      ) {
        assert.equal(singleMissing.trace.outcome.found, false);
        assert.equal(singleMissing.trace.outcome.index, -1);
        assert.equal(singleMissing.trace.outcome.value, null);
        assert.deepEqual(singleMissing.trace.outcome.searchedArray, [42]);
      }
    }
  }
});

test("Duplicatas, números negativos e alvo ausente funcionam corretamente nos 3 algoritmos", () => {
  const duplicatesInput: AlgorithmInput = {
    kind: "searching",
    values: [-12, -3, 7, 7, 7, 15, 28],
    target: 7,
  };

  for (const mod of searchingAlgorithms) {
    assertValidSteps(mod, duplicatesInput);
    const res = runAlgorithmSafely(mod, duplicatesInput);
    assert.equal(res.ok, true);
    if (res.ok && res.trace.outcome.kind === "search-result") {
      assert.equal(res.trace.outcome.found, true);
      assert.equal(res.trace.outcome.value, 7);
      const idx = res.trace.outcome.index;
      assert.ok(idx >= 2 && idx <= 4);
      assert.equal(res.trace.outcome.searchedArray[idx], 7);
    }
  }

  const negativesFound: AlgorithmInput = {
    kind: "searching",
    values: [-64, -41, -19, -5, 0, 8, 23],
    target: -41,
  };
  const negativesMissing: AlgorithmInput = {
    kind: "searching",
    values: [-64, -41, -19, -5, 0, 8, 23],
    target: -25,
  };

  for (const mod of searchingAlgorithms) {
    assertValidSteps(mod, negativesFound);
    const foundRes = runAlgorithmSafely(mod, negativesFound);
    assert.equal(foundRes.ok, true);
    if (foundRes.ok && foundRes.trace.outcome.kind === "search-result") {
      assert.equal(foundRes.trace.outcome.found, true);
      assert.equal(foundRes.trace.outcome.index, 1);
      assert.equal(foundRes.trace.outcome.value, -41);
    }

    assertValidSteps(mod, negativesMissing);
    const missingRes = runAlgorithmSafely(mod, negativesMissing);
    assert.equal(missingRes.ok, true);
    if (missingRes.ok && missingRes.trace.outcome.kind === "search-result") {
      assert.equal(missingRes.trace.outcome.found, false);
      assert.equal(missingRes.trace.outcome.index, -1);
      assert.equal(missingRes.trace.outcome.value, null);
    }
  }
});

test("Pré-condição de ordenação automática em Busca Binária e Jump Search vs Busca Linear", () => {
  const unsortedInput: AlgorithmInput = {
    kind: "searching",
    values: [25, -8, 4, 0, -19, 12],
    target: 4,
  };

  const linearRes = runAlgorithmSafely(linearSearchModule, unsortedInput);
  assert.equal(linearRes.ok, true);
  if (linearRes.ok && linearRes.trace.outcome.kind === "search-result") {
    assert.equal(linearRes.trace.outcome.found, true);
    assert.equal(linearRes.trace.outcome.index, 2);
    assert.deepEqual(
      linearRes.trace.outcome.searchedArray,
      [25, -8, 4, 0, -19, 12]
    );
    const firstVisual = linearRes.trace.steps[0]?.visual;
    if (firstVisual?.kind === "search") {
      assert.equal(firstVisual.sortedNote, undefined);
    }
  }

  for (const sortedMod of [binarySearchModule, jumpSearchModule]) {
    assertValidSteps(sortedMod, unsortedInput);
    const res = runAlgorithmSafely(sortedMod, unsortedInput);
    assert.equal(res.ok, true);
    if (res.ok && res.trace.outcome.kind === "search-result") {
      assert.equal(res.trace.outcome.found, true);
      assert.deepEqual(
        res.trace.outcome.searchedArray,
        [-19, -8, 0, 4, 12, 25]
      );
      assert.equal(res.trace.outcome.index, 3);
      assert.equal(res.trace.outcome.value, 4);
      for (const step of res.trace.steps) {
        assert.equal(step.visual.kind, "search");
        if (step.visual.kind === "search") {
          assert.equal(step.visual.sortedNote, SORTED_NOTE);
        }
      }
    }

    const alreadySortedInput: AlgorithmInput = {
      kind: "searching",
      values: [-19, -8, 0, 4, 12, 25],
      target: 12,
    };
    const alreadyRes = runAlgorithmSafely(sortedMod, alreadySortedInput);
    assert.equal(alreadyRes.ok, true);
    if (alreadyRes.ok) {
      for (const step of alreadyRes.trace.steps) {
        if (step.visual.kind === "search") {
          assert.equal(step.visual.sortedNote, undefined);
        }
      }
    }
  }
});

test("Imutabilidade estrita com Object.freeze profundo em execução direta e via runAlgorithmSafely", () => {
  const frozenValues = Object.freeze([30, -10, 5, 0, -25, 18]);
  const frozenInput: AlgorithmInput = Object.freeze({
    kind: "searching",
    values: frozenValues,
    target: 5,
  });

  for (const mod of searchingAlgorithms) {
    const directOut = mod.run(frozenInput);
    assert.ok(directOut.steps.length > 0);
    assert.deepEqual(frozenValues, [30, -10, 5, 0, -25, 18]);

    const safeOut = runAlgorithmSafely(mod, frozenInput);
    assert.equal(safeOut.ok, true);
    assert.deepEqual(frozenValues, [30, -10, 5, 0, -25, 18]);
  }
});

test("Benchmark em n = 256 comprova hierarquia O(n) > O(√n) > O(log n)", () => {
  const size = 256;
  const linearInput = linearSearchModule.createBenchmarkInput(size);
  const jumpInput = jumpSearchModule.createBenchmarkInput(size);
  const binaryInput = binarySearchModule.createBenchmarkInput(size);

  const linearRes = runAlgorithmSafely(linearSearchModule, linearInput);
  const jumpRes = runAlgorithmSafely(jumpSearchModule, jumpInput);
  const binaryRes = runAlgorithmSafely(binarySearchModule, binaryInput);

  assert.equal(linearRes.ok, true);
  assert.equal(jumpRes.ok, true);
  assert.equal(binaryRes.ok, true);

  if (linearRes.ok && jumpRes.ok && binaryRes.ok) {
    const linearOps = linearRes.trace.totalOperations;
    const jumpOps = jumpRes.trace.totalOperations;
    const binaryOps = binaryRes.trace.totalOperations;

    assert.ok(
      linearOps > jumpOps,
      `Esperado linearOps (${linearOps}) > jumpOps (${jumpOps}) em n=256`
    );
    assert.ok(
      jumpOps > binaryOps,
      `Esperado jumpOps (${jumpOps}) > binaryOps (${binaryOps}) em n=256`
    );
    assert.equal(linearOps, 256);
    assert.ok(jumpOps >= 30 && jumpOps <= 33);
    assert.equal(binaryOps, 9);
  }

  const series = computeBenchmarkSeries(searchingAlgorithms);
  assert.equal(series.length, 3);
  for (const entry of series) {
    assert.equal(entry.points.length, 6);
  }
});
