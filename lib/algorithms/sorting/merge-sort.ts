import type {
  AlgorithmInput,
  AlgorithmModule,
  AlgorithmRunOutput,
  AlgorithmStep,
  BarState,
} from "../../types";

const PSEUDOCODE: readonly string[] = [
  "procedimento mergeSort(A, esq, dir):",
  "  se esq >= dir então retorne",
  "  meio ← ⌊(esq + dir) / 2⌋",
  "  mergeSort(A, esq, meio)",
  "  mergeSort(A, meio + 1, dir)",
  "  intercalar(A, esq, meio, dir):",
  "    copie A[esq..meio] para E e A[meio+1..dir] para D",
  "    enquanto houver itens em E e D faça:",
  "      se E[i] <= D[j] então A[k] ← E[i++] senão A[k] ← D[j++]",
  "    copie os itens restantes de E ou D para A[k..dir]",
  "  retorne A ordenado",
];

function createReverseInput(size: number): AlgorithmInput {
  const safeSize = Math.max(0, Math.trunc(size));
  return {
    kind: "sorting",
    values: Array.from({ length: safeSize }, (_, idx) => safeSize - idx),
  };
}

function buildMergeStates(
  length: number,
  left: number,
  right: number,
  overrides?: ReadonlyMap<number, BarState>
): BarState[] {
  const states: BarState[] = [];
  for (let idx = 0; idx < length; idx += 1) {
    const override = overrides?.get(idx);
    if (override !== undefined) {
      states.push(override);
    } else if (idx >= left && idx <= right) {
      states.push("subarray");
    } else {
      states.push("default");
    }
  }
  return states;
}

function runMergeSort(input: AlgorithmInput): AlgorithmRunOutput {
  if (input.kind !== "sorting") {
    throw new Error("Merge Sort requer entrada do tipo 'sorting'.");
  }

  const arr = [...input.values];
  const n = arr.length;
  const steps: AlgorithmStep[] = [];
  let comparisons = 0;
  let writes = 0;

  if (n <= 1) {
    steps.push({
      activeLine: 2,
      narration:
        n === 0
          ? "Vetor vazio: nenhuma divisão ou intercalação necessária."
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
    narration: `Iniciando Merge Sort recursivo no intervalo A[0..${n - 1}].`,
    variables: { n, esq: 0, dir: n - 1 },
    metrics: { comparisons: 0, writes: 0, totalOperations: 0 },
    visual: {
      kind: "bars",
      values: [...arr],
      states: arr.map((): BarState => "default"),
      range: { left: 0, right: n - 1 },
    },
  });

  function mergeRange(left: number, mid: number, right: number): void {
    const leftPart = arr.slice(left, mid + 1);
    const rightPart = arr.slice(mid + 1, right + 1);
    const isFullRange = left === 0 && right === n - 1;

    steps.push({
      activeLine: 7,
      narration: `Intercalando subvetores ordenados A[${left}..${mid}] (${leftPart.length} itens) e A[${mid + 1}..${right}] (${rightPart.length} itens).`,
      variables: {
        esq: left,
        meio: mid,
        dir: right,
        tamEsq: leftPart.length,
        tamDir: rightPart.length,
      },
      metrics: {
        comparisons,
        writes,
        totalOperations: comparisons + writes,
      },
      visual: {
        kind: "bars",
        values: [...arr],
        states: buildMergeStates(n, left, right),
        range: { left, right },
      },
    });

    let i = 0;
    let j = 0;
    let k = left;

    while (i < leftPart.length && j < rightPart.length) {
      const leftVal = leftPart[i];
      const rightVal = rightPart[j];
      if (leftVal === undefined || rightVal === undefined) {
        break;
      }

      comparisons += 1;
      const compareOverrides = new Map<number, BarState>();
      compareOverrides.set(Math.min(left + i, mid), "comparing");
      compareOverrides.set(Math.min(mid + 1 + j, right), "comparing");
      if (isFullRange) {
        for (let idx = 0; idx < k; idx += 1) {
          if (!compareOverrides.has(idx)) {
            compareOverrides.set(idx, "sorted");
          }
        }
      }

      steps.push({
        activeLine: 8,
        narration: `Comparando frente da esquerda E[${i}] = ${leftVal} com frente da direita D[${j}] = ${rightVal}.`,
        variables: {
          esq: left,
          meio: mid,
          dir: right,
          i,
          j,
          k,
          "E[i]": leftVal,
          "D[j]": rightVal,
        },
        metrics: {
          comparisons,
          writes,
          totalOperations: comparisons + writes,
        },
        visual: {
          kind: "bars",
          values: [...arr],
          states: buildMergeStates(n, left, right, compareOverrides),
          range: { left, right },
        },
      });

      const takeLeft = leftVal <= rightVal;
      const chosen = takeLeft ? leftVal : rightVal;
      arr[k] = chosen;
      writes += 1;
      if (takeLeft) {
        i += 1;
      } else {
        j += 1;
      }

      const writeOverrides = new Map<number, BarState>();
      if (isFullRange) {
        for (let idx = 0; idx < k; idx += 1) {
          writeOverrides.set(idx, "sorted");
        }
      }
      writeOverrides.set(k, "swapping");

      steps.push({
        activeLine: 9,
        narration: `Escrevendo ${chosen} em A[${k}] (${takeLeft ? "menor ou igual veio de E" : "menor veio de D"}).`,
        variables: {
          esq: left,
          meio: mid,
          dir: right,
          i,
          j,
          k,
          escrito: chosen,
        },
        metrics: {
          comparisons,
          writes,
          totalOperations: comparisons + writes,
        },
        visual: {
          kind: "bars",
          values: [...arr],
          states: buildMergeStates(n, left, right, writeOverrides),
          range: { left, right },
        },
      });

      k += 1;
    }

    while (i < leftPart.length) {
      const remLeft = leftPart[i];
      if (remLeft === undefined) {
        break;
      }
      arr[k] = remLeft;
      writes += 1;
      i += 1;

      const remOverrides = new Map<number, BarState>();
      if (isFullRange) {
        for (let idx = 0; idx < k; idx += 1) {
          remOverrides.set(idx, "sorted");
        }
      }
      remOverrides.set(k, "swapping");

      steps.push({
        activeLine: 10,
        narration: `Copiando item restante ${remLeft} da metade esquerda E para A[${k}].`,
        variables: { esq: left, meio: mid, dir: right, i, j, k, escrito: remLeft },
        metrics: {
          comparisons,
          writes,
          totalOperations: comparisons + writes,
        },
        visual: {
          kind: "bars",
          values: [...arr],
          states: buildMergeStates(n, left, right, remOverrides),
          range: { left, right },
        },
      });

      k += 1;
    }

    while (j < rightPart.length) {
      const remRight = rightPart[j];
      if (remRight === undefined) {
        break;
      }
      arr[k] = remRight;
      writes += 1;
      j += 1;

      const remOverrides = new Map<number, BarState>();
      if (isFullRange) {
        for (let idx = 0; idx < k; idx += 1) {
          remOverrides.set(idx, "sorted");
        }
      }
      remOverrides.set(k, "swapping");

      steps.push({
        activeLine: 10,
        narration: `Copiando item restante ${remRight} da metade direita D para A[${k}].`,
        variables: { esq: left, meio: mid, dir: right, i, j, k, escrito: remRight },
        metrics: {
          comparisons,
          writes,
          totalOperations: comparisons + writes,
        },
        visual: {
          kind: "bars",
          values: [...arr],
          states: buildMergeStates(n, left, right, remOverrides),
          range: { left, right },
        },
      });

      k += 1;
    }
  }

  function sortRange(left: number, right: number, depth: number): void {
    if (left >= right) {
      return;
    }

    const mid = Math.floor((left + right) / 2);

    steps.push({
      activeLine: 3,
      narration: `Dividindo A[${left}..${right}] no meio = ${mid} em A[${left}..${mid}] e A[${mid + 1}..${right}].`,
      variables: { esq: left, meio: mid, dir: right, nivel: depth },
      metrics: {
        comparisons,
        writes,
        totalOperations: comparisons + writes,
      },
      visual: {
        kind: "bars",
        values: [...arr],
        states: buildMergeStates(n, left, right),
        range: { left, right },
      },
    });

    sortRange(left, mid, depth + 1);
    sortRange(mid + 1, right, depth + 1);
    mergeRange(left, mid, right);
  }

  sortRange(0, n - 1, 0);

  steps.push({
    activeLine: 11,
    narration: "Merge Sort concluído: todas as partes foram intercaladas em ordem crescente.",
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

export const mergeSortModule: AlgorithmModule = {
  slug: "merge-sort",
  name: "Merge Sort",
  category: "sorting",
  status: "pronto",
  disciplines: ["fpaa"],
  inputKind: "sorting",
  summary:
    "Divide recursivamente o vetor ao meio até subvetores unitários e intercala pares ordenados em tempo linear por nível, garantindo O(n log n) em todos os casos.",
  invariant:
    "Ao concluir intercalar(esq, meio, dir), o subvetor A[esq..dir] contém os mesmos elementos originais em ordem não-decrescente e estável.",
  complexity: {
    best: "O(n log n)",
    average: "O(n log n)",
    worst: "O(n log n)",
    space: "O(n)",
    stable: true,
  },
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: "mixed",
      label: "Desordenado misto",
      description:
        "Oito elementos variados para visualizar a árvore de divisão e intercalação em níveis.",
      input: { kind: "sorting", values: [38, 27, 43, 3, 9, 82, 10, 19] },
    },
    {
      id: "reverse",
      label: "Ordem inversa (pior caso)",
      description:
        "Vetor invertido que comprova o limite garantido O(n log n) sem degradação.",
      input: { kind: "sorting", values: [64, 51, 39, 28, 17, 9, 4, 1] },
    },
    {
      id: "negatives-duplicates",
      label: "Negativos e duplicatas",
      description:
        "Demonstra intercalação estável com valores negativos, zero e elementos repetidos.",
      input: { kind: "sorting", values: [12, -7, 12, 0, -19, 5, -7, 3] },
    },
    {
      id: "nearly-sorted",
      label: "Quase ordenado",
      description:
        "Mostra que o Merge Sort realiza a mesma divisão equilibrada mesmo com poucos desvios.",
      input: { kind: "sorting", values: [-6, 1, 9, 15, 12, 24, 30, 41] },
    },
  ],
  benchmarkSizes: [4, 8, 12, 16, 24, 32],
  createBenchmarkInput: createReverseInput,
  run: runMergeSort,
};
