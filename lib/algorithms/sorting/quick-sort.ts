import type {
  AlgorithmInput,
  AlgorithmModule,
  AlgorithmRunOutput,
  AlgorithmStep,
  BarState,
} from "../../types";

const PSEUDOCODE: readonly string[] = [
  "procedimento quickSort(A, esq, dir):",
  "  se esq >= dir então retorne",
  "  meio ← ⌊(esq + dir) / 2⌋",
  "  troque A[meio] ↔ A[dir]; pivo ← A[dir]",
  "  i ← esq",
  "  para j de esq até dir - 1 faça:",
  "    se A[j] <= pivo então:",
  "      troque A[i] ↔ A[j]; i ← i + 1",
  "  troque A[i] ↔ A[dir]",
  "  quickSort(A, esq, i - 1)",
  "  quickSort(A, i + 1, dir)",
  "  retorne A ordenado",
];

function createReverseInput(size: number): AlgorithmInput {
  const safeSize = Math.max(0, Math.trunc(size));
  return {
    kind: "sorting",
    values: Array.from({ length: safeSize }, (_, idx) => safeSize - idx),
  };
}

function buildQuickStates(
  lockedSorted: readonly boolean[],
  activeRange?: { readonly left: number; readonly right: number },
  overrides?: ReadonlyMap<number, BarState>
): BarState[] {
  const states: BarState[] = [];
  for (let idx = 0; idx < lockedSorted.length; idx += 1) {
    const override = overrides?.get(idx);
    if (override !== undefined) {
      states.push(override);
    } else if (lockedSorted[idx]) {
      states.push("sorted");
    } else if (
      activeRange !== undefined &&
      idx >= activeRange.left &&
      idx <= activeRange.right
    ) {
      states.push("subarray");
    } else {
      states.push("default");
    }
  }
  return states;
}

function runQuickSort(input: AlgorithmInput): AlgorithmRunOutput {
  if (input.kind !== "sorting") {
    throw new Error("Quick Sort requer entrada do tipo 'sorting'.");
  }

  const arr = [...input.values];
  const n = arr.length;
  const lockedSorted: boolean[] = arr.map(() => false);
  const steps: AlgorithmStep[] = [];
  let comparisons = 0;
  let writes = 0;

  if (n <= 1) {
    if (n === 1) {
      lockedSorted[0] = true;
    }
    steps.push({
      activeLine: 2,
      narration:
        n === 0
          ? "Vetor vazio: nenhuma partição necessária."
          : `Vetor unitário (${arr[0] ?? 0}) já está ordenado.`,
      variables: { n },
      metrics: { comparisons: 0, writes: 0, totalOperations: 0 },
      visual: {
        kind: "bars",
        values: [...arr],
        states: arr.map((): BarState => "sorted"),
      },
    });

    return {
      steps,
      outcome: { kind: "sorted", values: [...arr] },
    };
  }

  steps.push({
    activeLine: 1,
    narration: `Iniciando Quick Sort em A[0..${n - 1}] com escolha de pivô central.`,
    variables: { n, esq: 0, dir: n - 1 },
    metrics: { comparisons: 0, writes: 0, totalOperations: 0 },
    visual: {
      kind: "bars",
      values: [...arr],
      states: buildQuickStates(lockedSorted, { left: 0, right: n - 1 }),
      range: { left: 0, right: n - 1 },
    },
  });

  function sortSubarray(low: number, high: number): void {
    if (low > high) {
      return;
    }

    if (low === high) {
      lockedSorted[low] = true;
      const singleVal = arr[low] ?? 0;
      steps.push({
        activeLine: 2,
        narration: `Subvetor unitário A[${low}] = ${singleVal} fixado em sua posição definitiva.`,
        variables: { esq: low, dir: high, fixado: singleVal },
        metrics: {
          comparisons,
          writes,
          totalOperations: comparisons + writes,
        },
        visual: {
          kind: "bars",
          values: [...arr],
          states: buildQuickStates(lockedSorted, { left: low, right: high }),
          range: { left: low, right: high },
        },
      });
      return;
    }

    const mid = Math.floor((low + high) / 2);
    const midVal = arr[mid];
    const highVal = arr[high];
    if (midVal === undefined || highVal === undefined) {
      return;
    }

    const pivo = midVal;
    if (mid !== high) {
      arr[mid] = highVal;
      arr[high] = midVal;
      writes += 2;
    }

    const pivotSetupOverrides = new Map<number, BarState>();
    if (mid !== high) {
      pivotSetupOverrides.set(mid, "swapping");
    }
    pivotSetupOverrides.set(high, "pivot");

    steps.push({
      activeLine: 4,
      narration: `Selecionando pivô central A[${mid}] = ${pivo} e posicionando-o em A[${high}] para particionar A[${low}..${high}].`,
      variables: { esq: low, meio: mid, dir: high, pivo, i: low },
      metrics: {
        comparisons,
        writes,
        totalOperations: comparisons + writes,
      },
      visual: {
        kind: "bars",
        values: [...arr],
        states: buildQuickStates(
          lockedSorted,
          { left: low, right: high },
          pivotSetupOverrides
        ),
        range: { left: low, right: high },
      },
    });

    let i = low;

    for (let j = low; j < high; j += 1) {
      const current = arr[j];
      if (current === undefined) {
        continue;
      }

      comparisons += 1;
      const compareOverrides = new Map<number, BarState>();
      compareOverrides.set(high, "pivot");
      compareOverrides.set(j, "comparing");

      steps.push({
        activeLine: 7,
        narration: `Comparando A[${j}] = ${current} com o pivô ${pivo}.`,
        variables: {
          esq: low,
          dir: high,
          i,
          j,
          "A[j]": current,
          pivo,
        },
        metrics: {
          comparisons,
          writes,
          totalOperations: comparisons + writes,
        },
        visual: {
          kind: "bars",
          values: [...arr],
          states: buildQuickStates(
            lockedSorted,
            { left: low, right: high },
            compareOverrides
          ),
          range: { left: low, right: high },
        },
      });

      if (current <= pivo) {
        const swapOverrides = new Map<number, BarState>();
        swapOverrides.set(high, "pivot");

        if (i !== j) {
          const atI = arr[i];
          if (atI !== undefined) {
            arr[i] = current;
            arr[j] = atI;
            writes += 2;
          }
          swapOverrides.set(i, "swapping");
          swapOverrides.set(j, "swapping");
          const prevI = i;
          i += 1;

          steps.push({
            activeLine: 8,
            narration: `${current} <= ${pivo}: trocando A[${prevI}] ↔ A[${j}] e avançando i para ${i}.`,
            variables: { esq: low, dir: high, i, j, pivo },
            metrics: {
              comparisons,
              writes,
              totalOperations: comparisons + writes,
            },
            visual: {
              kind: "bars",
              values: [...arr],
              states: buildQuickStates(
                lockedSorted,
                { left: low, right: high },
                swapOverrides
              ),
              range: { left: low, right: high },
            },
          });
        } else {
          swapOverrides.set(i, "swapping");
          i += 1;

          steps.push({
            activeLine: 8,
            narration: `${current} <= ${pivo} já está na partição esquerda; avançando fronteira i para ${i}.`,
            variables: { esq: low, dir: high, i, j, pivo },
            metrics: {
              comparisons,
              writes,
              totalOperations: comparisons + writes,
            },
            visual: {
              kind: "bars",
              values: [...arr],
              states: buildQuickStates(
                lockedSorted,
                { left: low, right: high },
                swapOverrides
              ),
              range: { left: low, right: high },
            },
          });
        }
      }
    }

    if (i !== high) {
      const atI = arr[i];
      const atHigh = arr[high];
      if (atI !== undefined && atHigh !== undefined) {
        arr[i] = atHigh;
        arr[high] = atI;
        writes += 2;
      }
    }

    lockedSorted[i] = true;
    const placeOverrides = new Map<number, BarState>();
    if (i !== high) {
      placeOverrides.set(high, "swapping");
    }
    placeOverrides.set(i, "sorted");

    steps.push({
      activeLine: 9,
      narration: `Pivô ${pivo} colocado em sua posição final definitiva A[${i}].`,
      variables: { esq: low, dir: high, i, pivo },
      metrics: {
        comparisons,
        writes,
        totalOperations: comparisons + writes,
      },
      visual: {
        kind: "bars",
        values: [...arr],
        states: buildQuickStates(
          lockedSorted,
          { left: low, right: high },
          placeOverrides
        ),
        range: { left: low, right: high },
      },
    });

    sortSubarray(low, i - 1);
    sortSubarray(i + 1, high);
  }

  sortSubarray(0, n - 1);

  steps.push({
    activeLine: 12,
    narration: "Quick Sort concluído: todos os elementos foram particionados em ordem crescente.",
    variables: { n },
    metrics: {
      comparisons,
      writes,
      totalOperations: comparisons + writes,
    },
    visual: {
      kind: "bars",
      values: [...arr],
      states: arr.map((): BarState => "sorted"),
    },
  });

  return {
    steps,
    outcome: { kind: "sorted", values: [...arr] },
  };
}

export const quickSortModule: AlgorithmModule = {
  slug: "quick-sort",
  name: "Quick Sort",
  category: "sorting",
  status: "pronto",
  disciplines: ["fpaa"],
  inputKind: "sorting",
  summary:
    "Escolhe o elemento central como pivô, particiona o subvetor separando menores ou iguais à esquerda e maiores à direita, e ordena recursivamente cada lado in-place.",
  invariant:
    "Durante a partição de A[esq..dir] com pivô p, A[esq..i-1] <= p e A[i..j-1] > p; ao final da partição, o pivô ocupa sua posição definitiva.",
  complexity: {
    best: "O(n log n)",
    average: "O(n log n)",
    worst: "O(n²)",
    space: "O(log n)",
    stable: false,
  },
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: "mixed",
      label: "Desordenado misto",
      description:
        "Particionamentos sucessivos usando o elemento central como pivô.",
      input: { kind: "sorting", values: [29, 10, 14, 37, 13, 42, 6, 21] },
    },
    {
      id: "reverse",
      label: "Ordem inversa (pivô central)",
      description:
        "Vetor invertido que mantém divisões equilibradas O(n log n) graças ao pivô no meio.",
      input: { kind: "sorting", values: [56, 48, 39, 31, 22, 15, 8, 2] },
    },
    {
      id: "negatives-duplicates",
      label: "Negativos e duplicatas",
      description:
        "Testa partição com números negativos, zero e múltiplos valores repetidos.",
      input: { kind: "sorting", values: [18, -9, 0, 18, -9, 7, -25, 7] },
    },
    {
      id: "nearly-sorted",
      label: "Quase ordenado",
      description:
        "Subvetores já alinhados com poucas trocas em torno dos pivôs centrais.",
      input: { kind: "sorting", values: [-4, 3, 9, 16, 12, 25, 33, 47] },
    },
  ],
  benchmarkSizes: [4, 8, 12, 16, 24, 32],
  createBenchmarkInput: createReverseInput,
  run: runQuickSort,
};
