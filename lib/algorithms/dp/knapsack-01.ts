import type {
  AlgorithmInput,
  AlgorithmModule,
  AlgorithmStep,
  DpCell,
  DpCellState,
  KnapsackItem,
} from "../../types";

const BENCHMARK_FIXED_ITEMS: readonly KnapsackItem[] = [
  { name: "Câmera", weight: 2, value: 6 },
  { name: "Sensor", weight: 3, value: 8 },
  { name: "Bateria", weight: 4, value: 11 },
  { name: "Rádio", weight: 5, value: 14 },
  { name: "Drone", weight: 7, value: 20 },
];

function cellKey(r: number, c: number): string {
  return `${r}:${c}`;
}

function readMatrixValue(
  matrix: readonly (readonly (number | null)[])[],
  r: number,
  c: number
): number {
  const val = matrix[r]?.[c];
  return typeof val === "number" ? val : 0;
}

function writeMatrixValue(
  matrix: (number | null)[][],
  r: number,
  c: number,
  val: number
): void {
  const row = matrix[r];
  if (row && c >= 0 && c < row.length) {
    row[c] = val;
  }
}

function buildMatrixCells(
  matrix: readonly (readonly (number | null)[])[],
  highlights: Readonly<Record<string, DpCellState>>
): readonly (readonly DpCell[])[] {
  return matrix.map((row, rIdx) =>
    row.map((val, cIdx) => {
      const override = highlights[cellKey(rIdx, cIdx)];
      if (override !== undefined) {
        return {
          value: val === null ? "—" : val,
          state: override,
        };
      }
      if (val === null) {
        return { value: "—", state: "empty" };
      }
      return { value: val, state: "computed" };
    })
  );
}

export const knapsack01Module: AlgorithmModule = {
  slug: "knapsack-01",
  name: "Mochila 0/1 (Knapsack)",
  category: "dp",
  status: "pronto",
  disciplines: ["fpaa"],
  inputKind: "dp-knapsack",
  summary:
    "Resolve o problema clássico da Mochila 0/1 preenchendo uma matriz (n + 1) × (W + 1) de subproblemas e reconstrói o subconjunto ótimo por retrocesso (backtracking).",
  invariant:
    "Após concluir a linha i, cada célula dp[i][w] contém o valor máximo alcançável usando um subconjunto dos i primeiros itens sem exceder o peso w.",
  complexity: {
    best: "O(n · W)",
    average: "O(n · W)",
    worst: "O(n · W)",
    space: "O(n · W)",
  },
  pseudocode: [
    "função mochila01(itens[1..n], W):",
    "  para w de 0 até W: dp[0][w] ← 0",
    "  para i de 1 até n faça:",
    "    para w de 0 até W faça:",
    "      se peso[i] <= w então:",
    "        dp[i][w] ← máx(dp[i-1][w], valor[i] + dp[i-1][w - peso[i]])",
    "      senão:",
    "        dp[i][w] ← dp[i-1][w]",
    "  wRestante ← W; selecionados ← []",
    "  para i de n descendo até 1 faça:",
    "    se dp[i][wRestante] != dp[i-1][wRestante]: incluir item i e descontar peso[i]",
    "  retorne (dp[n][W], selecionados)",
  ],
  presets: [
    {
      id: "kit-padrao",
      label: "Kit de expedição (padrão)",
      description:
        "Quatro equipamentos candidatos para capacidade W = 7 combinando valor e peso de forma ótima.",
      input: {
        kind: "dp-knapsack",
        capacity: 7,
        items: [
          { name: "Câmera", weight: 3, value: 10 },
          { name: "Bateria", weight: 2, value: 7 },
          { name: "Drone", weight: 4, value: 13 },
          { name: "Lanterna", weight: 1, value: 4 },
        ],
      },
    },
    {
      id: "armadilha-gulosa",
      label: "Armadilha gulosa",
      description:
        "Um item pesado (peso 9, valor 16) tenta enganar a estratégia gulosa em W = 10, mas dois itens 5kg/10 somam 20.",
      input: {
        kind: "dp-knapsack",
        capacity: 10,
        items: [
          { name: "Servidor", weight: 9, value: 16 },
          { name: "SSD", weight: 5, value: 10 },
          { name: "RAM", weight: 5, value: 10 },
        ],
      },
    },
    {
      id: "capacidade-zero",
      label: "Capacidade zero (W = 0)",
      description:
        "Caso limite onde a mochila tem capacidade zero: nenhum item cabe e o valor máximo é 0.",
      input: {
        kind: "dp-knapsack",
        capacity: 0,
        items: [
          { name: "Notebook", weight: 3, value: 12 },
          { name: "Livro", weight: 2, value: 6 },
        ],
      },
    },
    {
      id: "sem-itens",
      label: "Lista de itens vazia",
      description:
        "Caso limite com zero itens disponíveis em capacidade W = 6.",
      input: {
        kind: "dp-knapsack",
        capacity: 6,
        items: [],
      },
    },
  ],
  benchmarkSizes: [4, 6, 8, 12, 16, 20],
  createBenchmarkInput(size: number): AlgorithmInput {
    const capacity = Math.max(1, Math.trunc(size));
    return {
      kind: "dp-knapsack",
      capacity,
      items: BENCHMARK_FIXED_ITEMS.map((item) => ({ ...item })),
    };
  },
  run(input: AlgorithmInput) {
    if (input.kind !== "dp-knapsack") {
      throw new Error(
        `Entrada inválida para Mochila 0/1: esperado "dp-knapsack", recebido "${input.kind}".`
      );
    }

    const capacity = Math.max(0, Math.trunc(input.capacity));
    const items: KnapsackItem[] = input.items.map((item) => ({
      name: item.name,
      weight: Math.max(1, Math.trunc(item.weight)),
      value: Math.max(0, Math.trunc(item.value)),
    }));
    const n = items.length;

    const rowHeaders: string[] = [
      "0: ∅",
      ...items.map(
        (item, idx) => `${idx + 1}: ${item.name} (${item.weight}kg, $${item.value})`
      ),
    ];
    const colHeaders: string[] = Array.from(
      { length: capacity + 1 },
      (_, w) => `w=${w}`
    );
    const title = `Matriz DP da Mochila 0/1 (${n} ${n === 1 ? "item" : "itens"} × capacidade W=${capacity})`;

    const dp: (number | null)[][] = Array.from({ length: n + 1 }, () =>
      Array.from({ length: capacity + 1 }, () => null)
    );

    const steps: AlgorithmStep[] = [];
    let comparisons = 0;
    let writes = 0;

    const baseHighlights: Record<string, DpCellState> = {};
    for (let w = 0; w <= capacity; w += 1) {
      writeMatrixValue(dp, 0, w, 0);
      baseHighlights[cellKey(0, w)] = "computing";
      writes += 1;
    }

    steps.push({
      activeLine: 2,
      narration: `Inicializamos a linha base i = 0 (zero itens considerados) com valor 0 para todas as capacidades w = 0..${capacity}.`,
      variables: { itens: n, capacidadeW: capacity, linhaBase: 0 },
      metrics: {
        comparisons,
        writes,
        totalOperations: comparisons + writes,
      },
      visual: {
        kind: "dp-table",
        title,
        rowHeaders,
        colHeaders,
        cells: buildMatrixCells(dp, baseHighlights),
        summaryBadge: `Linha base 0..${capacity} zerada`,
      },
    });

    for (let i = 1; i <= n; i += 1) {
      const item = items[i - 1];
      if (!item) continue;

      for (let w = 0; w <= capacity; w += 1) {
        comparisons += 1;
        if (item.weight <= w) {
          const withoutItem = readMatrixValue(dp, i - 1, w);
          const prevCap = w - item.weight;
          const withItem = item.value + readMatrixValue(dp, i - 1, prevCap);
          comparisons += 1;
          const best = withItem > withoutItem ? withItem : withoutItem;
          writeMatrixValue(dp, i, w, best);
          writes += 1;

          const highlights: Record<string, DpCellState> = {
            [cellKey(i - 1, w)]: "dependency",
            [cellKey(i - 1, prevCap)]: "dependency",
            [cellKey(i, w)]: "computing",
          };

          steps.push({
            activeLine: 6,
            narration: `Item "${item.name}" (peso ${item.weight}, valor ${item.value}) cabe em w=${w}: máx(excluir=${withoutItem}, incluir=${item.value}+dp[${i - 1}][${prevCap}]=${withItem}) = ${best}.`,
            variables: {
              i,
              item: item.name,
              w,
              excluir: withoutItem,
              incluir: withItem,
              "dp[i][w]": best,
            },
            metrics: {
              comparisons,
              writes,
              totalOperations: comparisons + writes,
            },
            visual: {
              kind: "dp-table",
              title,
              rowHeaders,
              colHeaders,
              cells: buildMatrixCells(dp, highlights),
              summaryBadge: `dp[${i}][${w}] = ${best}`,
            },
          });
        } else {
          const inherited = readMatrixValue(dp, i - 1, w);
          writeMatrixValue(dp, i, w, inherited);
          writes += 1;

          steps.push({
            activeLine: 8,
            narration: `Item "${item.name}" (peso ${item.weight}) excede a capacidade w=${w}; herdamos dp[${i - 1}][${w}] = ${inherited}.`,
            variables: {
              i,
              item: item.name,
              pesoItem: item.weight,
              w,
              "dp[i][w]": inherited,
            },
            metrics: {
              comparisons,
              writes,
              totalOperations: comparisons + writes,
            },
            visual: {
              kind: "dp-table",
              title,
              rowHeaders,
              colHeaders,
              cells: buildMatrixCells(dp, {
                [cellKey(i - 1, w)]: "dependency",
                [cellKey(i, w)]: "computing",
              }),
              summaryBadge: `dp[${i}][${w}] = ${inherited}`,
            },
          });
        }
      }
    }

    const optimalHighlights: Record<string, DpCellState> = {};
    const selectedReversed: string[] = [];
    let totalWeight = 0;
    let remW = capacity;

    for (let i = n; i >= 1; i -= 1) {
      const item = items[i - 1];
      if (!item) continue;

      optimalHighlights[cellKey(i, remW)] = "optimal";
      const currentVal = readMatrixValue(dp, i, remW);
      const aboveVal = readMatrixValue(dp, i - 1, remW);
      comparisons += 1;

      if (currentVal !== aboveVal && remW >= item.weight) {
        selectedReversed.push(item.name);
        totalWeight += item.weight;
        const nextW = remW - item.weight;

        steps.push({
          activeLine: 11,
          narration: `Backtracking em dp[${i}][${remW}] (${currentVal}) != dp[${i - 1}][${remW}] (${aboveVal}): selecionamos "${item.name}" e reduzimos wRestante de ${remW} para ${nextW}.`,
          variables: {
            i,
            itemEscolhido: item.name,
            wAntes: remW,
            wRestante: nextW,
            pesoAcumulado: totalWeight,
          },
          metrics: {
            comparisons,
            writes,
            totalOperations: comparisons + writes,
          },
          visual: {
            kind: "dp-table",
            title,
            rowHeaders,
            colHeaders,
            cells: buildMatrixCells(dp, {
              ...optimalHighlights,
              [cellKey(i - 1, remW)]: "dependency",
              [cellKey(i - 1, nextW)]: "dependency",
            }),
            summaryBadge: `Incluído: ${item.name}`,
          },
        });

        remW = nextW;
      } else {
        steps.push({
          activeLine: 10,
          narration: `Backtracking em dp[${i}][${remW}] (${currentVal}) == dp[${i - 1}][${remW}] (${aboveVal}): item "${item.name}" não foi necessário; mantemos wRestante = ${remW}.`,
          variables: {
            i,
            itemIgnorado: item.name,
            wRestante: remW,
            pesoAcumulado: totalWeight,
          },
          metrics: {
            comparisons,
            writes,
            totalOperations: comparisons + writes,
          },
          visual: {
            kind: "dp-table",
            title,
            rowHeaders,
            colHeaders,
            cells: buildMatrixCells(dp, {
              ...optimalHighlights,
              [cellKey(i - 1, remW)]: "dependency",
            }),
            summaryBadge: `Ignorado: ${item.name}`,
          },
        });
      }
    }

    optimalHighlights[cellKey(0, remW)] = "optimal";
    const selectedItems = [...selectedReversed].reverse();
    const maxValue = readMatrixValue(dp, n, capacity);

    steps.push({
      activeLine: 12,
      narration:
        selectedItems.length > 0
          ? `Reconstrução ótima concluída: valor máximo ${maxValue} usando peso ${totalWeight}/${capacity} com [${selectedItems.join(", ")}].`
          : `Reconstrução ótima concluída: valor máximo ${maxValue} (nenhum item selecionado para capacidade ${capacity}).`,
      variables: {
        valorMaximo: maxValue,
        pesoTotal: totalWeight,
        capacidadeW: capacity,
        qtdSelecionados: selectedItems.length,
      },
      metrics: {
        comparisons,
        writes,
        totalOperations: comparisons + writes,
      },
      visual: {
        kind: "dp-table",
        title,
        rowHeaders,
        colHeaders,
        cells: buildMatrixCells(dp, optimalHighlights),
        summaryBadge: `Ótimo = ${maxValue} (peso ${totalWeight}/${capacity})`,
      },
    });

    return {
      steps,
      outcome: {
        kind: "dp-knapsack-result",
        maxValue,
        totalWeight,
        selectedItems,
      },
    };
  },
};
