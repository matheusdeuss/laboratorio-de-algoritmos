import type {
  AlgorithmInput,
  AlgorithmModule,
  AlgorithmRunOutput,
  AlgorithmStep,
  BarState,
} from "../../types";

const PSEUDOCODE: readonly string[] = [
  "procedimento bubbleSort(A[0..n-1]):",
  "  se n <= 1 então retorne A",
  "  para i de 0 até n - 2 faça:",
  "    trocou ← falso",
  "    para j de 0 até n - 2 - i faça:",
  "      se A[j] > A[j + 1] então:",
  "        troque A[j] ↔ A[j + 1]",
  "        trocou ← verdadeiro",
  "    se não trocou então interrompa",
  "  retorne A",
];

function createReverseInput(size: number): AlgorithmInput {
  const safeSize = Math.max(0, Math.trunc(size));
  return {
    kind: "sorting",
    values: Array.from({ length: safeSize }, (_, idx) => safeSize - idx),
  };
}

function buildBarStates(
  length: number,
  sortedFrom: number,
  overrides?: ReadonlyMap<number, BarState>
): BarState[] {
  const states: BarState[] = [];
  for (let idx = 0; idx < length; idx += 1) {
    const override = overrides?.get(idx);
    if (override !== undefined) {
      states.push(override);
    } else if (idx >= sortedFrom) {
      states.push("sorted");
    } else {
      states.push("default");
    }
  }
  return states;
}

function runBubbleSort(input: AlgorithmInput): AlgorithmRunOutput {
  if (input.kind !== "sorting") {
    throw new Error("Bubble Sort requer entrada do tipo 'sorting'.");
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
          ? "Vetor vazio: nenhuma operação necessária."
          : `Vetor com 1 elemento (${arr[0] ?? 0}) já está ordenado.`,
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
    narration: `Iniciando Bubble Sort em um vetor de ${n} elementos.`,
    variables: { n },
    metrics: { comparisons: 0, writes: 0, totalOperations: 0 },
    visual: {
      kind: "bars",
      values: [...arr],
      states: buildBarStates(n, n),
      range: { left: 0, right: n - 1 },
    },
  });

  for (let i = 0; i < n - 1; i += 1) {
    let trocou = false;
    const unsortedRight = n - 1 - i;

    steps.push({
      activeLine: 4,
      narration: `Passagem i = ${i}: varrendo o prefixo A[0..${unsortedRight}] com trocou = falso.`,
      variables: { n, i, trocou },
      metrics: {
        comparisons,
        writes,
        totalOperations: comparisons + writes,
      },
      visual: {
        kind: "bars",
        values: [...arr],
        states: buildBarStates(n, n - i),
        range: { left: 0, right: unsortedRight },
      },
    });

    for (let j = 0; j < unsortedRight; j += 1) {
      const leftVal = arr[j];
      const rightVal = arr[j + 1];
      if (leftVal === undefined || rightVal === undefined) {
        continue;
      }

      comparisons += 1;
      const compareOverrides = new Map<number, BarState>();
      compareOverrides.set(j, "comparing");
      compareOverrides.set(j + 1, "comparing");

      steps.push({
        activeLine: 6,
        narration: `Comparando A[${j}] = ${leftVal} com A[${j + 1}] = ${rightVal}.`,
        variables: {
          n,
          i,
          j,
          "A[j]": leftVal,
          "A[j+1]": rightVal,
          trocou,
        },
        metrics: {
          comparisons,
          writes,
          totalOperations: comparisons + writes,
        },
        visual: {
          kind: "bars",
          values: [...arr],
          states: buildBarStates(n, n - i, compareOverrides),
          range: { left: 0, right: unsortedRight },
        },
      });

      if (leftVal > rightVal) {
        arr[j] = rightVal;
        arr[j + 1] = leftVal;
        writes += 2;
        trocou = true;

        const swapOverrides = new Map<number, BarState>();
        swapOverrides.set(j, "swapping");
        swapOverrides.set(j + 1, "swapping");

        steps.push({
          activeLine: 7,
          narration: `${leftVal} > ${rightVal}: trocando A[${j}] e A[${j + 1}].`,
          variables: {
            n,
            i,
            j,
            "A[j]": rightVal,
            "A[j+1]": leftVal,
            trocou,
          },
          metrics: {
            comparisons,
            writes,
            totalOperations: comparisons + writes,
          },
          visual: {
            kind: "bars",
            values: [...arr],
            states: buildBarStates(n, n - i, swapOverrides),
            range: { left: 0, right: unsortedRight },
          },
        });
      }
    }

    const fixedIndex = n - 1 - i;
    const fixedVal = arr[fixedIndex] ?? 0;

    if (!trocou) {
      steps.push({
        activeLine: 9,
        narration: `Nenhuma troca ocorreu na passagem i = ${i}; o vetor já está ordenado e a execução encerra antecipadamente.`,
        variables: { n, i, trocou },
        metrics: {
          comparisons,
          writes,
          totalOperations: comparisons + writes,
        },
        visual: {
          kind: "bars",
          values: [...arr],
          states: buildBarStates(n, 0),
        },
      });
      break;
    }

    steps.push({
      activeLine: 9,
      narration: `Fim da passagem i = ${i}: elemento ${fixedVal} fixado na posição final ${fixedIndex}.`,
      variables: { n, i, trocou, fixadoEm: fixedIndex },
      metrics: {
        comparisons,
        writes,
        totalOperations: comparisons + writes,
      },
      visual: {
        kind: "bars",
        values: [...arr],
        states: buildBarStates(n, fixedIndex),
        range: { left: 0, right: Math.max(0, fixedIndex - 1) },
      },
    });
  }

  steps.push({
    activeLine: 10,
    narration: "Bubble Sort concluído: todos os elementos estão em ordem crescente.",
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

export const bubbleSortModule: AlgorithmModule = {
  slug: "bubble-sort",
  name: "Bubble Sort",
  category: "sorting",
  status: "pronto",
  disciplines: ["fpaa"],
  inputKind: "sorting",
  summary:
    "Percorre o vetor repetidamente comparando pares adjacentes e flutuando o maior elemento para o final a cada passagem, com parada antecipada quando nenhuma troca ocorre.",
  invariant:
    "Ao final da passagem i, os últimos i + 1 elementos ocupam suas posições finais definitivas em ordem crescente.",
  complexity: {
    best: "O(n)",
    average: "O(n²)",
    worst: "O(n²)",
    space: "O(1)",
    stable: true,
  },
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: "mixed",
      label: "Desordenado misto",
      description:
        "Amostra variada para acompanhar trocas adjacentes e o sufixo ordenado crescendo.",
      input: { kind: "sorting", values: [34, 12, 48, 7, 29, 19, 3, 25] },
    },
    {
      id: "reverse",
      label: "Ordem inversa (pior caso)",
      description:
        "Vetor estritamente decrescente que força todas as n(n-1)/2 comparações e trocas.",
      input: { kind: "sorting", values: [50, 42, 35, 28, 21, 14, 7, 1] },
    },
    {
      id: "negatives-duplicates",
      label: "Negativos e duplicatas",
      description:
        "Combina valores negativos, zero e chaves repetidas preservando estabilidade.",
      input: { kind: "sorting", values: [15, -8, 0, 15, -22, 4, -8, 9] },
    },
    {
      id: "nearly-sorted",
      label: "Quase ordenado",
      description:
        "Apenas um par fora de ordem para demonstrar a parada antecipada em O(n).",
      input: { kind: "sorting", values: [-5, 2, 8, 14, 11, 23, 31, 40] },
    },
  ],
  benchmarkSizes: [4, 8, 12, 16, 24, 32],
  createBenchmarkInput: createReverseInput,
  run: runBubbleSort,
};
