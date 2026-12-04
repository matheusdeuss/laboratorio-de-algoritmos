import type {
  AlgorithmInput,
  AlgorithmOutcome,
  AlgorithmStep,
  GraphEditor,
  VisualState,
} from "./types";
import {
  formatEdges,
  parseActivitiesInput,
  parseCoinsInput,
  parseGraphInput,
  parseMaxMinInput,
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

export function getLessonFields(
  input: AlgorithmInput,
  editor?: GraphEditor
): readonly LessonField[] {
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
      const origem = { id: "origem", rotulo: "Origem", valor: input.startNode, largura: 100, opcoes };
      const destino = { id: "destino", rotulo: "Destino", valor: input.targetNode, largura: 100, opcoes };
      if (!editor) return [origem, destino];
      return [
        {
          id: "arestas",
          rotulo: `Ligações, como A${input.directed ? ">" : "-"}B${input.weighted ? ":4" : ""}`,
          valor: formatEdges(input.edges, input.nodes, input.directed, input.weighted),
          largura: 340,
        },
        ...(editor.start ? [origem] : []),
        ...(editor.target ? [destino] : []),
      ];
    }
    case "maxmin":
      return [
        { id: "lista", rotulo: "Vetor", valor: input.values.join(", "), largura: 280 },
        { id: "versao", rotulo: "Versão", valor: String(input.version), largura: 100, opcoes: ["1", "2", "3", "4"] },
      ];
    case "coins":
      return [
        { id: "moedas", rotulo: "Moedas", valor: input.coins.join(", "), largura: 220 },
        { id: "valor", rotulo: "Troco, de 0 a 40", valor: String(input.amount), largura: 140 },
      ];
    case "activities":
      return [
        {
          id: "atividades",
          rotulo: "Atividades, nome:início-fim",
          valor: input.activities.map((item) => `${item.name}:${item.start}-${item.end}`).join(", "),
          largura: 420,
        },
      ];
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
  values: Readonly<Record<string, string>>,
  editor?: GraphEditor
): ParseResult<AlgorithmInput> {
  if (values.lista !== undefined && values.lista.trim() === "") {
    return { ok: false, error: "O vetor está vazio. Digite pelo menos um número." };
  }
  switch (base.kind) {
    case "maxmin":
      return parseMaxMinInput(values.lista ?? "", values.versao ?? String(base.version));
    case "coins":
      return parseCoinsInput(values.moedas ?? "", values.valor ?? "");
    case "activities":
      return parseActivitiesInput(values.atividades ?? "");
    case "sorting":
      return parseSortingInput(values.lista ?? "");
    case "searching":
      return parseSearchingInput(values.lista ?? "", values.alvo ?? "");
    case "graph": {
      const chosen = {
        ...base,
        startNode: values.origem ?? base.startNode,
        targetNode: values.destino ?? base.targetNode,
      };
      return editor && values.arestas !== undefined
        ? parseGraphInput(chosen, values.arestas, editor)
        : { ok: true, value: chosen };
    }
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
    case "maxmin-result":
      return outcome.max === null ? "Resultado: vetor vazio." : `Resultado: máximo ${outcome.max}, mínimo ${outcome.min}.`;
    case "selection-result":
      return `Resultado: ${outcome.selected.join(", ") || "nenhuma atividade"}.`;
    case "fraction-result":
      return `Resultado: valor ${outcome.totalValue.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}, peso ${outcome.totalWeight}.`;
    case "coins-result":
      return outcome.possible ? `Resultado: ${outcome.used.length} moeda(s) para ${outcome.amount}.` : "Resultado: o troco não foi fechado.";
    case "tree-result":
      return `Resultado: ${outcome.spanning ? "árvore" : "floresta"} de custo ${outcome.totalCost}.`;
    case "distances-result":
      return outcome.negativeCycle
        ? "Resultado: há um ciclo negativo."
        : outcome.path.length
          ? `Resultado: ${outcome.path.join(" → ")}, custo ${outcome.distances[outcome.target]}.`
          : "Resultado: não há caminho até o destino.";
    case "all-pairs-result":
      return outcome.negativeCycle ? "Resultado: há um ciclo negativo." : `Resultado: distâncias entre ${outcome.ids.length} vértices.`;
    case "topological-result":
      return outcome.hasCycle ? "Resultado: há um ciclo, então não existe ordem." : `Resultado: Kahn ${outcome.kahn.join(", ")}; DFS ${outcome.dfs.join(", ")}.`;
    case "coloring-result":
      return `Resultado: ${outcome.count} cor(es).`;
    case "flow-result":
      return `Resultado: fluxo máximo ${outcome.value}.`;
    case "matching-result":
      return `Resultado: ${outcome.pairs.map(([a, b]) => `${a} com ${b}`).join(", ") || "nenhum par"}.`;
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