import type {
  AlgorithmInput,
  AlgorithmOutcome,
  AlgorithmStep,
  VisualState,
} from "./types";
import {
  parseFibInput,
  parseKnapsackInput,
  parseLcsInput,
  parseSearchingInput,
  parseSortingInput,
  type ParseResult,
} from "./inputParser";

export interface LessonField {
  readonly id: string;
  readonly rotulo: string;
  readonly valor: string;
  readonly largura: number;
  readonly opcoes?: readonly string[];
}

export interface PredictionQuestion {
  readonly stepIndex: number;
  readonly visual: VisualState;
  readonly depois: VisualState;
  readonly agora: string;
  readonly opcoes: readonly string[];
  readonly certa: number;
}

export function getLessonFields(input: AlgorithmInput): readonly LessonField[] {
  switch (input.kind) {
    case "sorting":
      return [
        {
          id: "lista",
          rotulo: "Vetor",
          valor: input.values.join(", "),
          largura: 300,
        },
      ];
    case "searching":
      return [
        {
          id: "lista",
          rotulo: "Vetor",
          valor: input.values.join(", "),
          largura: 270,
        },
        {
          id: "alvo",
          rotulo: "Alvo",
          valor: String(input.target),
          largura: 90,
        },
      ];
    case "graph": {
      const opcoes = input.nodes.map((node) => node.id);
      return [
        {
          id: "origem",
          rotulo: "Origem",
          valor: input.startNode,
          largura: 100,
          opcoes,
        },
        {
          id: "destino",
          rotulo: "Destino",
          valor: input.targetNode,
          largura: 100,
          opcoes,
        },
      ];
    }
    case "dp-fib":
      return [
        {
          id: "n",
          rotulo: "n, de 0 a 30",
          valor: String(input.n),
          largura: 130,
        },
      ];
    case "dp-knapsack":
      return [
        {
          id: "cap",
          rotulo: "Capacidade",
          valor: String(input.capacity),
          largura: 110,
        },
        {
          id: "itens",
          rotulo: "Itens, nome:peso:valor",
          valor: input.items
            .map((item) => `${item.name}:${item.weight}:${item.value}`)
            .join(", "),
          largura: 300,
        },
      ];
    case "dp-lcs":
      return [
        {
          id: "a",
          rotulo: "Texto A",
          valor: input.textA,
          largura: 170,
        },
        {
          id: "b",
          rotulo: "Texto B",
          valor: input.textB,
          largura: 170,
        },
      ];
    default: {
      const _exhaustive: never = input;
      return _exhaustive;
    }
  }
}

export function applyLessonFields(
  base: AlgorithmInput,
  values: Readonly<Record<string, string>>
): ParseResult<AlgorithmInput> {
  switch (base.kind) {
    case "sorting":
      return parseSortingInput(values.lista ?? "");
    case "searching":
      return parseSearchingInput(values.lista ?? "", values.alvo ?? "");
    case "graph":
      return {
        ok: true,
        value: {
          ...base,
          startNode: values.origem ?? base.startNode,
          targetNode: values.destino ?? base.targetNode,
        },
      };
    case "dp-fib":
      return parseFibInput(values.n ?? "");
    case "dp-knapsack":
      return parseKnapsackInput(values.cap ?? "", values.itens ?? "");
    case "dp-lcs":
      return parseLcsInput(values.a ?? "", values.b ?? "");
    default: {
      const _exhaustive: never = base;
      return _exhaustive;
    }
  }
}

export function summarizeOutcome(outcome: AlgorithmOutcome): string {
  switch (outcome.kind) {
    case "sorted":
      return `Resultado: ${outcome.values.join(", ")}.`;
    case "search-result":
      return outcome.found
        ? `Resultado: ${outcome.value} está no índice ${outcome.index}.`
        : "Resultado: o alvo não está no vetor.";
    case "graph-result":
      return outcome.reachable
        ? `Resultado: ${outcome.path.join(" → ")}${
            outcome.totalCost !== null ? `, custo ${outcome.totalCost}` : ""
          }.`
        : "Resultado: não há caminho até o destino.";
    case "dp-fib-result":
      return `Resultado: F(${outcome.n}) = ${outcome.value}.`;
    case "dp-knapsack-result":
      return `Resultado: valor ${outcome.maxValue}, peso ${
        outcome.totalWeight
      }${outcome.selectedItems.length ? `, com ${outcome.selectedItems.join(", ")}` : ""}.`;
    case "dp-lcs-result":
      return `Resultado: "${outcome.subsequence || "∅"}", com ${
        outcome.length
      } letras.`;
    default: {
      const _exhaustive: never = outcome;
      return _exhaustive;
    }
  }
}

export function formatVariable(value: string | number | boolean | null): string {
  return value === null ? "∞" : String(value);
}

/* A resposta certa é a narração do passo seguinte; as distratores vêm de passos próximos. */
export function buildPredictionQuestions(
  steps: readonly AlgorithmStep[]
): readonly PredictionQuestion[] {
  const total = Math.min(5, Math.max(0, steps.length - 3));
  const questions: PredictionQuestion[] = [];

  for (let q = 0; q < total; q += 1) {
    const index = 1 + Math.floor((q * (steps.length - 3)) / Math.max(1, total));
    const current = steps[index];
    const next = steps[index + 1];
    if (!current || !next) continue;

    const pool = steps
      .map((step, stepIndex) => ({ step, stepIndex }))
      .filter(
        ({ step, stepIndex }) =>
          stepIndex !== index &&
          stepIndex !== index + 1 &&
          step.narration !== next.narration &&
          step.narration !== current.narration
      );

    pool.sort(
      (a, b) =>
        (a.step.activeLine === next.activeLine ? 100 : 0) +
        Math.abs(a.stepIndex - index) -
        ((b.step.activeLine === next.activeLine ? 100 : 0) +
          Math.abs(b.stepIndex - index))
    );

    const wrong: string[] = [];
    for (const candidate of pool) {
      if (wrong.length >= 2) break;
      if (!wrong.includes(candidate.step.narration)) {
        wrong.push(candidate.step.narration);
      }
    }
    if (wrong.length < 2) continue;

    const options = [...wrong];
    options.splice((index + q) % 3, 0, next.narration);
    questions.push({
      stepIndex: index,
      visual: current.visual,
      depois: next.visual,
      agora: current.narration,
      opcoes: options,
      certa: options.indexOf(next.narration),
    });
  }

  return questions;
}