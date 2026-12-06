import test from "node:test";
import assert from "node:assert/strict";
import {
  parseActivitiesInput,
  parseFibInput,
  parseKnapsackInput,
  parseLcsInput,
  parseNumberList,
  parseSearchingInput,
  parseSortingInput,
  parseTargetNumber,
  MAX_ARRAY_ITEMS,
} from "../lib/inputParser";
import {
  evaluateArenaVerdict,
  getArenaModule,
  getArenaPresets,
  normalizeArenaInput,
} from "../lib/arena";
import { summarizeOutcome } from "../lib/lesson";
import { getAllAlgorithms } from "../lib/registry";
import { calcularFonteCodigoCqw } from "../lib/slide";
import { gerarSlideHtml } from "../lib/slideExport";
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
  assert.match(localTutor.answer, /Usar este caso/);
  assert.doesNotMatch(localTutor.answer, /Aplicar entrada gerada/);
});

test("parseActivitiesInput recusa lista vazia com mensagem clara", () => {
  const empty = parseActivitiesInput("");
  assert.equal(empty.ok, false);
  const spaces = parseActivitiesInput("   \n  ");
  assert.equal(spaces.ok, false);
});

test("Arena busca usa entrada ordenada coerente e respostas iguais entre Linear e Binária", () => {
  const linear = getArenaModule("linear-search");
  const binary = getArenaModule("binary-search");
  assert.ok(linear && binary);

  const presets = getArenaPresets(linear, binary);
  assert.ok(presets.length >= 3);

  for (const preset of presets) {
    const input = normalizeArenaInput(linear, binary, preset.input);
    const resA = runAlgorithmSafely(linear, input);
    const resB = runAlgorithmSafely(binary, input);
    assert.equal(resA.ok, true);
    assert.equal(resB.ok, true);
    if (resA.ok && resB.ok) {
      assert.equal(
        summarizeOutcome(resA.trace.outcome),
        summarizeOutcome(resB.trace.outcome)
      );
    }
  }
});

test("Arena não declara vencedor algoritmo que falhou em resolver o problema (troco 3 e 4 para 6)", () => {
  const greedy = getArenaModule("troco-guloso");
  const dp = getArenaModule("troco-minimo");
  assert.ok(greedy && dp);

  const input = { kind: "coins" as const, coins: [3, 4], amount: 6 };
  const resGreedy = runAlgorithmSafely(greedy, input);
  const resDp = runAlgorithmSafely(dp, input);
  assert.equal(resGreedy.ok, true);
  assert.equal(resDp.ok, true);
  if (resGreedy.ok && resDp.ok) {
    const verdict = evaluateArenaVerdict(
      greedy,
      resGreedy.trace.outcome,
      resGreedy.trace.totalOperations,
      dp,
      resDp.trace.outcome,
      resDp.trace.totalOperations
    );
    assert.equal(verdict.kind, "only-solved");
    if (verdict.kind === "only-solved") {
      assert.equal(verdict.winner.slug, "troco-minimo");
      assert.equal(verdict.loser.slug, "troco-guloso");
    }
  }
});

test("Slide HTML exportado mantém setas/PageDown ativos mesmo com foco em botão", () => {
  const mod = getArenaModule("bubble-sort");
  assert.ok(mod);
  const res = runAlgorithmSafely(mod, mod.presets[0].input);
  assert.equal(res.ok, true);
  if (res.ok) {
    const html = gerarSlideHtml({
      slug: mod.slug,
      nome: mod.name,
      pseudocodigo: mod.pseudocode,
      steps: res.trace.steps,
      outcome: res.trace.outcome,
      inicio: 0,
      opcoes: {
        tema: "escuro",
        formato: "inteiro",
        codigo: true,
        narracao: true,
        controles: true,
        perguntar: true,
      },
    });
    assert.doesNotMatch(html, /closest\('button,input,select,textarea,a'\)\)return/);
    assert.match(html, /e\.key===' '&&t&&t\.closest&&t\.closest\('button,a'\)/);
    assert.match(html, /height:100dvh/);
    assert.match(html, /overflow:hidden/);
    assert.match(html, /\[hidden\]\{display:none!important\}/);
    const mobileMedia = html.slice(html.indexOf("@media(max-width:760px)"));
    assert.match(mobileMedia, /\.palco\{flex:none;overflow:visible\}/);
    assert.match(mobileMedia, /\.palco svg\{width:100%;height:auto;max-height:none\}/);
    assert.doesNotMatch(html, /<link\b|<script\s+src=/i);
  }
});

test("exported HTML hides code and controls when disabled or in metade format (R2)", () => {
  const mod = getArenaModule("bubble-sort");
  assert.ok(mod);
  const res = runAlgorithmSafely(mod, mod.presets[0].input);
  assert.equal(res.ok, true);
  if (res.ok) {
    const metadeHtml = gerarSlideHtml({
      slug: mod.slug,
      nome: mod.name,
      pseudocodigo: mod.pseudocode,
      steps: res.trace.steps,
      outcome: res.trace.outcome,
      inicio: 0,
      opcoes: {
        tema: "escuro",
        formato: "metade",
        codigo: true,
        narracao: true,
        controles: false,
        perguntar: false,
      },
    });
    assert.match(metadeHtml, /"mostrarCodigo":false/);
    assert.match(metadeHtml, /"controles":false/);
    assert.match(metadeHtml, /\[hidden\]\{display:none!important\}/);
    assert.match(metadeHtml, /if\(!D\.mostrarCodigo\)lista\.hidden=true;/);
    assert.match(metadeHtml, /if\(!D\.controles\)controles\.hidden=true;/);
  }
});

test("pseudocode font sizing stays readable (>= 1.15cqw) across all 27 ready lessons", () => {
  const ready = getAllAlgorithms();
  assert.equal(ready.length, 27);
  for (const mod of ready) {
    const size = calcularFonteCodigoCqw(mod.pseudocode);
    assert.ok(size >= 1.15, `${mod.slug}: ${size}cqw`);
    assert.ok(size <= 1.35, `${mod.slug}: ${size}cqw`);
  }
});
