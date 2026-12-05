import type {
  AlgorithmInput,
  AlgorithmModule,
  AlgorithmPreset,
  AlgorithmRunOutput,
  AlgorithmStep,
  SearchCellState,
} from "../../types";

const PSEUDOCODE: readonly string[] = [
  "função buscaLinear(vetor, alvo):",
  "  para i de 0 até tamanho(vetor) - 1 faça:",
  "    se vetor[i] == alvo então:",
  "      retorne i  // alvo encontrado",
  "    // descarta índice i e avança",
  "  retorne -1  // alvo ausente",
];

const PRESETS: readonly [AlgorithmPreset, ...AlgorithmPreset[]] = [
  {
    id: "linear-found",
    label: "Alvo encontrado",
    description: "Vetor desordenado onde o alvo 29 aparece no meio da varredura.",
    input: {
      kind: "searching",
      values: [18, 7, 42, 3, 29, 11, 25, 9],
      target: 29,
    },
  },
  {
    id: "linear-missing",
    label: "Sem resultado (alvo ausente)",
    description: "Percorre todas as posições até confirmar que 30 não pertence ao vetor.",
    input: {
      kind: "searching",
      values: [14, 8, 27, 5, 39, 12, 46],
      target: 30,
    },
  },
  {
    id: "linear-negatives",
    label: "Com números negativos",
    description: "Busca pelo valor negativo -19 em um vetor misto com zero e positivos.",
    input: {
      kind: "searching",
      values: [15, -8, 0, -31, -19, 24, -4],
      target: -19,
    },
  },
  {
    id: "linear-worst",
    label: "Extremo final / pior caso",
    description: "Alvo localizado apenas na última posição, exigindo n comparações.",
    input: {
      kind: "searching",
      values: [6, 13, 21, 34, 48, 55, 63, 77, 91],
      target: 91,
    },
  },
];

function buildStates(
  length: number,
  currentIndex: number,
  currentState: SearchCellState
): SearchCellState[] {
  return Array.from({ length }, (_, idx) => {
    if (idx < currentIndex) return "eliminated";
    if (idx === currentIndex) return currentState;
    return "default";
  });
}

export const linearSearchModule: AlgorithmModule = {
  slug: "linear-search",
  name: "Busca Linear",
  category: "searching",
  status: "pronto",
  disciplines: ["fpaa"],
  inputKind: "searching",
  summary:
    "Inspeciona sequencialmente cada posição do vetor da esquerda para a direita até encontrar o alvo ou esgotar os elementos, sem exigir ordenação.",
  invariant:
    "Ao iniciar a verificação do índice i, nenhuma posição em vetor[0..i-1] contém o alvo.",
  complexity: {
    best: "O(1)",
    average: "O(n)",
    worst: "O(n)",
    space: "O(1)",
  },
  pseudocode: PSEUDOCODE,
  presets: PRESETS,
  benchmarkSizes: [8, 16, 32, 64, 128, 256],
  createBenchmarkInput(size: number): AlgorithmInput {
    const safeSize = Math.max(0, Math.trunc(size));
    return {
      kind: "searching",
      values: Array.from({ length: safeSize }, (_, idx) => idx * 2),
      target: safeSize * 2 + 1,
    };
  },
  run(input: AlgorithmInput): AlgorithmRunOutput {
    if (input.kind !== "searching") {
      throw new Error("Entrada inválida para Busca Linear: esperado 'searching'.");
    }

    const values = [...input.values];
    const target = input.target;
    const n = values.length;
    const steps: AlgorithmStep[] = [];
    let comparisons = 0;

    if (n === 0) {
      steps.push({
        activeLine: 1,
        narration: `Iniciando Busca Linear pelo alvo ${target} em um vetor vazio.`,
        variables: { alvo: target, tamanho: 0 },
        metrics: { comparisons: 0, writes: 0, totalOperations: 0 },
        visual: {
          kind: "search",
          values: [],
          target,
          states: [],
          pointers: [],
        },
      });
      steps.push({
        activeLine: 6,
        narration: `Vetor vazio: o alvo ${target} não está presente. Retornando -1.`,
        variables: { alvo: target, tamanho: 0, resultado: -1 },
        metrics: { comparisons: 0, writes: 0, totalOperations: 0 },
        visual: {
          kind: "search",
          values: [],
          target,
          states: [],
          pointers: [],
        },
      });
      return {
        steps,
        outcome: {
          kind: "search-result",
          found: false,
          index: -1,
          value: null,
          searchedArray: [],
        },
      };
    }

    steps.push({
      activeLine: 1,
      narration: `Iniciando Busca Linear para localizar o alvo ${target} em ${n} elemento(s).`,
      variables: { alvo: target, tamanho: n },
      metrics: { comparisons: 0, writes: 0, totalOperations: 0 },
      visual: {
        kind: "search",
        values: [...values],
        target,
        states: Array.from({ length: n }, () => "default"),
        pointers: [],
      },
    });

    for (let i = 0; i < n; i += 1) {
      const current = values[i];
      if (current === undefined) continue;

      comparisons += 1;
      const isMatch = current === target;

      steps.push({
        activeLine: 3,
        narration: isMatch
          ? `Comparando vetor[${i}] = ${current} com o alvo ${target}: igualdade confirmada!`
          : `Comparando vetor[${i}] = ${current} com o alvo ${target}: diferente, descartando índice ${i}.`,
        variables: { i, "vetor[i]": current, alvo: target, tamanho: n },
        metrics: {
          comparisons,
          writes: 0,
          totalOperations: comparisons,
        },
        visual: {
          kind: "search",
          values: [...values],
          target,
          states: buildStates(n, i, "checking"),
          pointers: [{ index: i, label: "i" }],
        },
      });

      if (isMatch) {
        steps.push({
          activeLine: 4,
          narration: `Alvo ${target} encontrado no índice ${i} após ${comparisons} comparação(ões).`,
          variables: { i, "vetor[i]": current, alvo: target, resultado: i },
          metrics: {
            comparisons,
            writes: 0,
            totalOperations: comparisons,
          },
          visual: {
            kind: "search",
            values: [...values],
            target,
            states: buildStates(n, i, "found"),
            pointers: [{ index: i, label: "encontrado" }],
          },
        });

        return {
          steps,
          outcome: {
            kind: "search-result",
            found: true,
            index: i,
            value: current,
            searchedArray: [...values],
          },
        };
      }
    }

    steps.push({
      activeLine: 6,
      narration: `Todos os ${n} elemento(s) foram inspecionados sem encontrar ${target}. Retornando -1.`,
      variables: { i: n, alvo: target, tamanho: n, resultado: -1 },
      metrics: {
        comparisons,
        writes: 0,
        totalOperations: comparisons,
      },
      visual: {
        kind: "search",
        values: [...values],
        target,
        states: Array.from({ length: n }, () => "eliminated"),
        pointers: [],
      },
    });

    return {
      steps,
      outcome: {
        kind: "search-result",
        found: false,
        index: -1,
        value: null,
        searchedArray: [...values],
      },
    };
  },
};
