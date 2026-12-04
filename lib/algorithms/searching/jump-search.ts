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
  "função jumpSearch(vetor, alvo):",
  "  bloco ← máx(1, piso(√tamanho(vetor)))",
  "  ant ← 0; fim ← mín(bloco, tamanho(vetor)) - 1",
  "  enquanto fim < tamanho(vetor) - 1 e vetor[fim] < alvo faça:",
  "    ant ← fim + 1; fim ← mín(ant + bloco - 1, tamanho(vetor) - 1)",
  "  para i de ant até fim faça:",
  "    se vetor[i] == alvo então retorne i",
  "    se vetor[i] > alvo então pare  // passou do alvo",
  "  retorne -1  // alvo ausente",
];

const PRESETS: readonly [AlgorithmPreset, ...AlgorithmPreset[]] = [
  {
    id: "jump-found",
    label: "Alvo encontrado",
    description: "Salta em blocos de √n até cercar o intervalo do valor 44 e refina linearmente.",
    input: {
      kind: "searching",
      values: [4, 9, 15, 22, 31, 44, 58, 67, 83],
      target: 44,
    },
  },
  {
    id: "jump-missing",
    label: "Sem resultado (alvo ausente)",
    description: "Para no bloco onde 30 deveria estar e interrompe ao encontrar um valor maior.",
    input: {
      kind: "searching",
      values: [3, 11, 18, 25, 34, 47, 60, 75, 89],
      target: 30,
    },
  },
  {
    id: "jump-negatives",
    label: "Com números negativos",
    description: "Salta sobre blocos negativos até localizar -11 em um vetor misto ordenado.",
    input: {
      kind: "searching",
      values: [-48, -35, -24, -11, -3, 0, 9, 21, 38],
      target: -11,
    },
  },
  {
    id: "jump-worst",
    label: "Extremo final / pior caso",
    description: "Percorre todos os saltos √n e varre o último bloco inteiro até o fim.",
    input: {
      kind: "searching",
      values: [5, 12, 19, 26, 33, 41, 49, 57, 68, 79],
      target: 85,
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

function buildBlockStates(
  length: number,
  ant: number,
  fim: number,
  focusIndex?: number,
  focusState?: SearchCellState,
  eliminatedBeforeIndex?: number
): SearchCellState[] {
  const cutoff = eliminatedBeforeIndex ?? ant;
  return Array.from({ length }, (_, idx) => {
    if (focusIndex !== undefined && focusState !== undefined && idx === focusIndex) {
      return focusState;
    }
    if (idx < cutoff) {
      return "eliminated";
    }
    if (idx >= ant && idx <= fim) {
      return "window";
    }
    return "default";
  });
}

export const jumpSearchModule: AlgorithmModule = {
  slug: "jump-search",
  name: "Busca por Saltos (Jump Search)",
  category: "searching",
  status: "pronto",
  disciplines: ["fpaa"],
  inputKind: "searching",
  summary:
    "Salta em blocos fixos de tamanho √n sobre um vetor ordenado para encontrar o bloco candidato e executa busca linear apenas dentro dele.",
  invariant:
    "Todos os elementos antes de 'ant' são estritamente menores que o alvo; após os saltos, o alvo só pode ocorrer em [ant..fim].",
  complexity: {
    best: "O(1)",
    average: "O(√n)",
    worst: "O(√n)",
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
      throw new Error("Entrada inválida para Jump Search: esperado 'searching'.");
    }

    const { values, sortedNote } = prepareSortedValues(input.values);
    const target = input.target;
    const n = values.length;
    const steps: AlgorithmStep[] = [];
    let comparisons = 0;

    if (n === 0) {
      steps.push({
        activeLine: 1,
        narration: `Iniciando Busca por Saltos pelo alvo ${target} em vetor vazio.`,
        variables: { alvo: target, tamanho: 0 },
        metrics: { comparisons: 0, writes: 0, totalOperations: 0 },
        visual: makeVisual([], target, [], [], sortedNote),
      });
      steps.push({
        activeLine: 9,
        narration: `Vetor vazio: alvo ${target} ausente. Retornando -1.`,
        variables: { alvo: target, tamanho: 0, resultado: -1 },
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

    const bloco = Math.max(1, Math.floor(Math.sqrt(n)));
    let ant = 0;
    let fim = Math.min(bloco, n) - 1;

    steps.push({
      activeLine: 3,
      narration:
        sortedNote !== undefined
          ? `Vetor ordenado automaticamente. Passo de salto bloco = √${n} ≈ ${bloco}; janela inicial [${ant}..${fim}].`
          : `Definido passo de salto bloco = √${n} ≈ ${bloco}. Primeiro bloco candidato: [${ant}..${fim}].`,
      variables: { bloco, ant, fim, alvo: target, tamanho: n },
      metrics: { comparisons: 0, writes: 0, totalOperations: 0 },
      visual: makeVisual(
        values,
        target,
        buildBlockStates(n, ant, fim),
        [
          { index: ant, label: "ant" },
          { index: fim, label: "fim" },
        ],
        sortedNote
      ),
    });

    while (fim < n - 1) {
      const endVal = values[fim];
      if (endVal === undefined) break;

      comparisons += 1;

      if (endVal < target) {
        steps.push({
          activeLine: 4,
          narration: `Testando topo do bloco: vetor[${fim}] = ${endVal} < ${target}. O bloco [${ant}..${fim}] inteiro é menor que o alvo.`,
          variables: { bloco, ant, fim, "vetor[fim]": endVal, alvo: target },
          metrics: {
            comparisons,
            writes: 0,
            totalOperations: comparisons,
          },
          visual: makeVisual(
            values,
            target,
            buildBlockStates(n, ant, fim, fim, "checking"),
            [
              { index: ant, label: "ant" },
              { index: fim, label: "fim" },
            ],
            sortedNote
          ),
        });

        const prevAnt = ant;
        const prevFim = fim;
        ant = fim + 1;
        fim = Math.min(ant + bloco - 1, n - 1);

        steps.push({
          activeLine: 5,
          narration: `Descartado [${prevAnt}..${prevFim}]; saltando para o próximo bloco [${ant}..${fim}].`,
          variables: { bloco, ant, fim, alvo: target, tamanho: n },
          metrics: {
            comparisons,
            writes: 0,
            totalOperations: comparisons,
          },
          visual: makeVisual(
            values,
            target,
            buildBlockStates(n, ant, fim),
            [
              { index: ant, label: "ant" },
              { index: fim, label: "fim" },
            ],
            sortedNote
          ),
        });
      } else {
        steps.push({
          activeLine: 4,
          narration: `Parada dos saltos: vetor[${fim}] = ${endVal} >= ${target}. Iniciando varredura linear no bloco [${ant}..${fim}].`,
          variables: { bloco, ant, fim, "vetor[fim]": endVal, alvo: target },
          metrics: {
            comparisons,
            writes: 0,
            totalOperations: comparisons,
          },
          visual: makeVisual(
            values,
            target,
            buildBlockStates(n, ant, fim, fim, "checking"),
            [
              { index: ant, label: "ant" },
              { index: fim, label: "fim" },
            ],
            sortedNote
          ),
        });
        break;
      }
    }

    for (let i = ant; i <= fim; i += 1) {
      const currVal = values[i];
      if (currVal === undefined) continue;

      comparisons += 1;

      if (currVal === target) {
        steps.push({
          activeLine: 7,
          narration: `Varredura linear no bloco [${ant}..${fim}]: vetor[${i}] = ${currVal} == ${target}. Alvo encontrado no índice ${i}!`,
          variables: {
            bloco,
            ant,
            fim,
            i,
            "vetor[i]": currVal,
            alvo: target,
            resultado: i,
          },
          metrics: {
            comparisons,
            writes: 0,
            totalOperations: comparisons,
          },
          visual: makeVisual(
            values,
            target,
            buildBlockStates(n, ant, fim, i, "found", i),
            [{ index: i, label: "encontrado" }],
            sortedNote
          ),
        });

        return {
          steps,
          outcome: {
            kind: "search-result",
            found: true,
            index: i,
            value: currVal,
            searchedArray: [...values],
          },
        };
      }

      if (currVal > target) {
        steps.push({
          activeLine: 8,
          narration: `Varredura linear: vetor[${i}] = ${currVal} > ${target}. Como o bloco está ordenado, ${target} não existe no vetor.`,
          variables: { bloco, ant, fim, i, "vetor[i]": currVal, alvo: target },
          metrics: {
            comparisons,
            writes: 0,
            totalOperations: comparisons,
          },
          visual: makeVisual(
            values,
            target,
            buildBlockStates(n, ant, fim, i, "checking", i),
            [
              { index: ant, label: "ant" },
              { index: i, label: "i" },
              { index: fim, label: "fim" },
            ],
            sortedNote
          ),
        });
        break;
      }

      steps.push({
        activeLine: 6,
        narration: `Varredura linear no bloco [${ant}..${fim}]: vetor[${i}] = ${currVal} < ${target}, avançando i.`,
        variables: { bloco, ant, fim, i, "vetor[i]": currVal, alvo: target },
        metrics: {
          comparisons,
          writes: 0,
          totalOperations: comparisons,
        },
        visual: makeVisual(
          values,
          target,
          buildBlockStates(n, ant, fim, i, "checking", i),
          [
            { index: ant, label: "ant" },
            { index: i, label: "i" },
            { index: fim, label: "fim" },
          ],
          sortedNote
        ),
      });
    }

    steps.push({
      activeLine: 9,
      narration: `Alvo ${target} ausente após ${comparisons} comparação(ões) entre saltos e varredura local. Retornando -1.`,
      variables: { bloco, ant, fim, alvo: target, resultado: -1 },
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
