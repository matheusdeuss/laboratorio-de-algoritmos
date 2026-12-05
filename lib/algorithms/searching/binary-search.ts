import type {
  AlgorithmInput,
  AlgorithmModule,
  AlgorithmPreset,
  AlgorithmRunOutput,
  AlgorithmStep,
  SearchCellState,
  SearchPointer,
  SearchVisualState,
} from "../../types";

const SORTED_NOTE = "Vetor ordenado automaticamente (pré-condição da busca)";

const PSEUDOCODE: readonly string[] = [
  "função buscaBinaria(vetor, alvo):",
  "  esq ← 0; dir ← tamanho(vetor) - 1",
  "  enquanto esq <= dir faça:",
  "    meio ← piso((esq + dir) / 2)",
  "    se vetor[meio] == alvo então retorne meio",
  "    se vetor[meio] < alvo então esq ← meio + 1",
  "    senão dir ← meio - 1",
  "  retorne -1  // janela vazia, alvo ausente",
];

const PRESETS: readonly [AlgorithmPreset, ...AlgorithmPreset[]] = [
  {
    id: "binary-found",
    label: "Alvo encontrado",
    description: "Divide o vetor ordenado ao meio sucessivamente até localizar 44.",
    input: {
      kind: "searching",
      values: [4, 9, 15, 22, 31, 44, 58, 67, 83],
      target: 44,
    },
  },
  {
    id: "binary-missing",
    label: "Sem resultado (alvo ausente)",
    description: "Reduz a janela [esq..dir] até ficar vazia ao procurar o valor ausente 30.",
    input: {
      kind: "searching",
      values: [3, 11, 18, 25, 34, 47, 60, 75, 89],
      target: 30,
    },
  },
  {
    id: "binary-negatives",
    label: "Com números negativos",
    description: "Localiza -19 em um vetor ordenado contendo números negativos, zero e positivos.",
    input: {
      kind: "searching",
      values: [-45, -32, -19, -8, 0, 12, 27, 41],
      target: -19,
    },
  },
  {
    id: "binary-worst",
    label: "Extremo final / pior caso",
    description: "Busca no limite direito com alvo inexistente acima do maior elemento.",
    input: {
      kind: "searching",
      values: [2, 6, 14, 20, 28, 36, 48, 59, 71, 84, 96],
      target: 99,
    },
  },
];

function prepareSortedValues(rawValues: readonly number[]): {
  readonly values: number[];
  readonly sortedNote?: string;
} {
  const copy = [...rawValues];
  let isAscending = true;
  for (let i = 1; i < copy.length; i += 1) {
    const prev = copy[i - 1];
    const curr = copy[i];
    if (prev !== undefined && curr !== undefined && prev > curr) {
      isAscending = false;
      break;
    }
  }
  if (!isAscending) {
    copy.sort((a, b) => a - b);
    return { values: copy, sortedNote: SORTED_NOTE };
  }
  return { values: copy };
}

function makeVisual(
  values: readonly number[],
  target: number,
  states: readonly SearchCellState[],
  pointers: readonly SearchPointer[],
  sortedNote?: string
): SearchVisualState {
  if (sortedNote !== undefined) {
    return {
      kind: "search",
      values: [...values],
      target,
      states: [...states],
      pointers: [...pointers],
      sortedNote,
    };
  }
  return {
    kind: "search",
    values: [...values],
    target,
    states: [...states],
    pointers: [...pointers],
  };
}

function buildWindowStates(
  length: number,
  esq: number,
  dir: number,
  focusIndex?: number,
  focusState?: SearchCellState
): SearchCellState[] {
  return Array.from({ length }, (_, idx) => {
    if (focusIndex !== undefined && focusState !== undefined && idx === focusIndex) {
      return focusState;
    }
    if (idx >= esq && idx <= dir) {
      return "window";
    }
    return "eliminated";
  });
}

export const binarySearchModule: AlgorithmModule = {
  slug: "binary-search",
  name: "Busca Binária",
  category: "searching",
  status: "pronto",
  disciplines: ["fpaa"],
  inputKind: "searching",
  summary:
    "Explora a ordenação do vetor inspecionando o elemento central da janela ativa e descartando metade dos candidatos a cada passo.",
  invariant:
    "Se o alvo pertence ao vetor ordenado, seu índice está sempre contido no intervalo fechado [esq..dir].",
  complexity: {
    best: "O(1)",
    average: "O(log n)",
    worst: "O(log n)",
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
      throw new Error("Entrada inválida para Busca Binária: esperado 'searching'.");
    }

    const { values, sortedNote } = prepareSortedValues(input.values);
    const target = input.target;
    const n = values.length;
    const steps: AlgorithmStep[] = [];
    let comparisons = 0;

    if (n === 0) {
      steps.push({
        activeLine: 2,
        narration: `Iniciando Busca Binária pelo alvo ${target} em vetor vazio (esq = 0, dir = -1).`,
        variables: { esq: 0, dir: -1, alvo: target, tamanho: 0 },
        metrics: { comparisons: 0, writes: 0, totalOperations: 0 },
        visual: makeVisual([], target, [], [], sortedNote),
      });
      steps.push({
        activeLine: 8,
        narration: `Janela inicial vazia (esq > dir): alvo ${target} ausente. Retornando -1.`,
        variables: { esq: 0, dir: -1, alvo: target, resultado: -1 },
        metrics: { comparisons: 0, writes: 0, totalOperations: 0 },
        visual: makeVisual([], target, [], [], sortedNote),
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

    let esq = 0;
    let dir = n - 1;

    steps.push({
      activeLine: 2,
      narration:
        sortedNote !== undefined
          ? `Vetor ordenado automaticamente para cumprir a pré-condição. Janela inicial definida em [${esq}..${dir}] para buscar ${target}.`
          : `Janela inicial de busca definida em [${esq}..${dir}] para localizar o alvo ${target}.`,
      variables: { esq, dir, alvo: target, tamanho: n },
      metrics: { comparisons: 0, writes: 0, totalOperations: 0 },
      visual: makeVisual(
        values,
        target,
        buildWindowStates(n, esq, dir),
        [
          { index: esq, label: "esq" },
          { index: dir, label: "dir" },
        ],
        sortedNote
      ),
    });

    while (esq <= dir) {
      const meio = Math.floor((esq + dir) / 2);
      const midVal = values[meio];
      if (midVal === undefined) break;

      comparisons += 1;

      steps.push({
        activeLine: 4,
        narration: `Calculado meio = ${meio} na janela [${esq}..${dir}]. Inspecionando vetor[${meio}] = ${midVal} contra o alvo ${target}.`,
        variables: { esq, meio, dir, "vetor[meio]": midVal, alvo: target },
        metrics: {
          comparisons,
          writes: 0,
          totalOperations: comparisons,
        },
        visual: makeVisual(
          values,
          target,
          buildWindowStates(n, esq, dir, meio, "checking"),
          [
            { index: esq, label: "esq" },
            { index: meio, label: "meio" },
            { index: dir, label: "dir" },
          ],
          sortedNote
        ),
      });

      if (midVal === target) {
        steps.push({
          activeLine: 5,
          narration: `vetor[${meio}] == ${target}: alvo encontrado no índice ${meio} em ${comparisons} comparação(ões)!`,
          variables: {
            esq,
            meio,
            dir,
            "vetor[meio]": midVal,
            alvo: target,
            resultado: meio,
          },
          metrics: {
            comparisons,
            writes: 0,
            totalOperations: comparisons,
          },
          visual: makeVisual(
            values,
            target,
            buildWindowStates(n, esq, dir, meio, "found"),
            [{ index: meio, label: "encontrado" }],
            sortedNote
          ),
        });

        return {
          steps,
          outcome: {
            kind: "search-result",
            found: true,
            index: meio,
            value: midVal,
            searchedArray: [...values],
          },
        };
      }

      if (midVal < target) {
        const oldEsq = esq;
        esq = meio + 1;
        const nextPointers: SearchPointer[] =
          esq <= dir
            ? [
                { index: esq, label: "esq" },
                { index: dir, label: "dir" },
              ]
            : [];

        steps.push({
          activeLine: 6,
          narration: `Como vetor[${meio}] = ${midVal} < ${target}, descartamos a metade esquerda [${oldEsq}..${meio}] e atualizamos esq ← ${esq}.`,
          variables: { esq, meio, dir, "vetor[meio]": midVal, alvo: target },
          metrics: {
            comparisons,
            writes: 0,
            totalOperations: comparisons,
          },
          visual: makeVisual(
            values,
            target,
            buildWindowStates(n, esq, dir),
            nextPointers,
            sortedNote
          ),
        });
      } else {
        const oldDir = dir;
        dir = meio - 1;
        const nextPointers: SearchPointer[] =
          esq <= dir
            ? [
                { index: esq, label: "esq" },
                { index: dir, label: "dir" },
              ]
            : [];

        steps.push({
          activeLine: 7,
          narration: `Como vetor[${meio}] = ${midVal} > ${target}, descartamos a metade direita [${meio}..${oldDir}] e atualizamos dir ← ${dir}.`,
          variables: { esq, meio, dir, "vetor[meio]": midVal, alvo: target },
          metrics: {
            comparisons,
            writes: 0,
            totalOperations: comparisons,
          },
          visual: makeVisual(
            values,
            target,
            buildWindowStates(n, esq, dir),
            nextPointers,
            sortedNote
          ),
        });
      }
    }

    steps.push({
      activeLine: 8,
      narration: `Janela esgotada (esq = ${esq} > dir = ${dir}) após ${comparisons} comparação(ões): alvo ${target} ausente. Retornando -1.`,
      variables: { esq, dir, alvo: target, resultado: -1 },
      metrics: {
        comparisons,
        writes: 0,
        totalOperations: comparisons,
      },
      visual: makeVisual(
        values,
        target,
        Array.from({ length: n }, () => "eliminated"),
        [],
        sortedNote
      ),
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
