import test from "node:test";
import assert from "node:assert/strict";
import {
  parseFibInput,
  parseKnapsackInput,
  parseLcsInput,
  parseNumberList,
  parseSearchingInput,
  parseSortingInput,
  parseTargetNumber,
  MAX_ARRAY_ITEMS,
} from "../lib/inputParser";
import { MAX_TRACE_STEPS, runAlgorithmSafely } from "../lib/runner";
import { buildLocalTutorResponse } from "../lib/aiTutorEngine";
import type { AlgorithmModule } from "../lib/types";

const dummyModule: AlgorithmModule = {
  slug: "dummy-sort",
  name: "Dummy Sort",
  category: "sorting",
  status: "pronto",
  disciplines: ["fpaa"],
  inputKind: "sorting",
  summary: "Módulo sintético para teste do runner.",
  invariant: "Entrada nunca é mutada.",
  complexity: { best: "O(1)", average: "O(n)", worst: "O(n)", space: "O(1)" },
  pseudocode: ["início", "fim"],
  presets: [
    {
      id: "default",
      label: "Padrão",
      description: "Teste",
      input: { kind: "sorting", values: [3, 1, 2] },
    },
  ],
  benchmarkSizes: [4, 8],
  createBenchmarkInput: (size) => ({
    kind: "sorting",
    values: Array.from({ length: size }, (_, i) => size - i),
  }),
  run: (input) => {
    if (input.kind !== "sorting") {
      throw new Error("Tipo incorreto");
    }
    const sorted = [...input.values].sort((a, b) => a - b);
    return {
      steps: [
        {
          activeLine: 99, // Out of range on purpose to verify clamping
          narration: "Ordenado",
          variables: { n: sorted.length },
          metrics: { comparisons: sorted.length, writes: 0, totalOperations: sorted.length },
          visual: {
            kind: "bars",
            values: sorted,
            states: sorted.map(() => "sorted"),
          },
        },
      ],
      outcome: { kind: "sorted", values: sorted },
    };
  },
};

test("inputParser lida com vazio, 1 item, repetidos, negativos, excesso e texto inválido", () => {
  const empty = parseSortingInput("   ");
  assert.equal(empty.ok, true);
  if (empty.ok && empty.value.kind === "sorting") {
    assert.deepEqual(empty.value.values, []);
  }

  const single = parseSortingInput("-42");
  assert.equal(single.ok, true);
  if (single.ok && single.value.kind === "sorting") {
    assert.deepEqual(single.value.values, [-42]);
  }

  const mixed = parseSortingInput("5, -3, 5, 0, -3");
  assert.equal(mixed.ok, true);
  if (mixed.ok && mixed.value.kind === "sorting") {
    assert.deepEqual(mixed.value.values, [5, -3, 5, 0, -3]);
  }

  const hugeRaw = Array.from({ length: 60 }, (_, i) => String(i)).join(", ");
  const huge = parseSortingInput(hugeRaw);
  assert.equal(huge.ok, true);
  if (huge.ok && huge.value.kind === "sorting") {
    assert.equal(huge.value.values.length, MAX_ARRAY_ITEMS);
    assert.ok(huge.warning);
  }

  const invalid = parseSortingInput("10, abc, 20");
  assert.equal(invalid.ok, false);

  const adjustedList = parseNumberList("5000, -5000, 2.6");
  assert.equal(adjustedList.ok, true);
  if (adjustedList.ok) {
    assert.deepEqual(adjustedList.value, [999, -999, 3]);
    assert.match(adjustedList.warning ?? "", /5000 → 999/);
    assert.match(adjustedList.warning ?? "", /2\.6 → 3/);
  }

  const validMinTarget = parseTargetNumber("-999");
  assert.equal(validMinTarget.ok, true);
  if (validMinTarget.ok) {
    assert.equal(validMinTarget.value, -999);
    assert.equal(validMinTarget.warning, undefined);
  }

  const decimalTarget = parseTargetNumber("999.4");
  assert.equal(decimalTarget.ok, false);

  const outOfRangeLowTarget = parseTargetNumber("-1200.5");
  assert.equal(outOfRangeLowTarget.ok, false);

  const searchBadTarget = parseSearchingInput("1, 2, 3", "xyz");
  assert.equal(searchBadTarget.ok, false);

  const searchOutOfRangeTarget = parseSearchingInput("1, 2, 999", "5000");
  assert.equal(searchOutOfRangeTarget.ok, false);

  const searchDecimalTarget = parseSearchingInput("1, 2, 999", "999.4");
  assert.equal(searchDecimalTarget.ok, false);

  const searchAdjustedList = parseSearchingInput("5000, 2, 3", "2");
  assert.equal(searchAdjustedList.ok, true);
  if (searchAdjustedList.ok && searchAdjustedList.value.kind === "searching") {
    assert.deepEqual(searchAdjustedList.value.values, [999, 2, 3]);
    assert.equal(searchAdjustedList.value.target, 2);
    assert.match(searchAdjustedList.warning ?? "", /5000 → 999/);
  }

  const fibNeg = parseFibInput("-2");
  assert.equal(fibNeg.ok, false);

  const fibCap = parseFibInput("99");
  assert.equal(fibCap.ok, true);
  if (fibCap.ok && fibCap.value.kind === "dp-fib") {
    assert.equal(fibCap.value.n, 30);
  }

  const knapOk = parseKnapsackInput("8", "Câmera:3:10, Livro:2:5");
  assert.equal(knapOk.ok, true);

  const knapBad = parseKnapsackInput("8", "ItemSemPesoValor");
  assert.equal(knapBad.ok, false);

  const knapZeroWeight = parseKnapsackInput("8", "Cabo:0:5");
  assert.equal(knapZeroWeight.ok, false);

  const lcsCapped = parseLcsInput("ABCDEFGHIJKLMNOPQRST", "XYZ");
  assert.equal(lcsCapped.ok, true);
  if (lcsCapped.ok && lcsCapped.value.kind === "dp-lcs") {
    assert.equal(lcsCapped.value.textA.length, 14);
  }
});

test("runAlgorithmSafely protege imutabilidade, limita linha ativa, trunca excesso de passos e isola falhas", () => {
  const originalValues = Object.freeze([9, 3, 7]);
  const frozenInput = Object.freeze({
    kind: "sorting" as const,
    values: originalValues,
  });

  const res = runAlgorithmSafely(dummyModule, frozenInput);
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.trace.steps[0]?.activeLine, 2);
    assert.deepEqual(originalValues, [9, 3, 7]);
  }

  const runawayModule: AlgorithmModule = {
    ...dummyModule,
    slug: "runaway",
    run: () => ({
      steps: Array.from({ length: MAX_TRACE_STEPS + 200 }, (_, idx) => ({
        activeLine: 1,
        narration: `Passo ${idx}`,
        variables: {},
        metrics: { comparisons: idx, writes: 0, totalOperations: idx },
        visual: { kind: "bars", values: [1], states: ["default"] },
      })),
      outcome: { kind: "sorted", values: [1] },
    }),
  };

  const capped = runAlgorithmSafely(runawayModule, {
    kind: "sorting",
    values: [1],
  });
  assert.equal(capped.ok, true);
  if (capped.ok) {
    assert.equal(capped.trace.truncated, true);
    assert.equal(capped.trace.steps.length, MAX_TRACE_STEPS);
  }

  const throwingModule: AlgorithmModule = {
    ...dummyModule,
    slug: "broken",
    run: () => {
      throw new Error("Falha simulada");
    },
  };

  const isolated = runAlgorithmSafely(throwingModule, {
    kind: "sorting",
    values: [1, 2],
  });
  assert.equal(isolated.ok, false);
});

test("Tutor local gera entrada e recusa pergunta livre sem rede", () => {
  const localTutor = buildLocalTutorResponse(dummyModule, {
    slug: "dummy-sort",
    mode: "generate-input",
    question: "vetor invertido com negativos",
    stepContext: {
      stepIndex: 0,
      totalSteps: 1,
      activeLine: 1,
      narration: "Teste",
      comparisons: 1,
      writes: 0,
      totalOperations: 1,
      variables: { i: 0 },
    },
  });
  assert.equal(localTutor.engine, "local-pedagogical");
  assert.ok(localTutor.generatedInput);

  const unsupportedQuestion = buildLocalTutorResponse(dummyModule, {
    slug: "dummy-sort",
    mode: "explain",
    question: "por que n log n?",
    stepContext: {
      stepIndex: 0,
      totalSteps: 1,
      activeLine: 1,
      narration: "Teste",
      comparisons: 1,
      writes: 0,
      totalOperations: 1,
      variables: { i: 0 },
    },
  });
  assert.match(unsupportedQuestion.answer, /não responde perguntas livres/);
  assert.doesNotMatch(unsupportedQuestion.answer, /Respondendo diretamente/);
});
