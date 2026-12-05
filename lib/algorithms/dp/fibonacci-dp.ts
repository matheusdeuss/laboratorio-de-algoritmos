import type {
  AlgorithmInput,
  AlgorithmModule,
  AlgorithmStep,
  DpCell,
  DpCellState,
} from "../../types";

const MAX_FIB_INDEX = 30;

function buildFibRow(
  values: readonly (number | null)[],
  highlights: Readonly<Record<number, DpCellState>>
): readonly (readonly DpCell[])[] {
  const row: DpCell[] = values.map((val, idx) => {
    const override = highlights[idx];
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
  });
  return [row];
}

export const fibonacciDpModule: AlgorithmModule = {
  slug: "fibonacci-dp",
  name: "Fibonacci (Tabulação DP)",
  category: "dp",
  status: "pronto",
  disciplines: ["fpaa"],
  inputKind: "dp-fib",
  summary:
    "Calcula F(n) de baixo para cima preenchendo uma tabela linear F(0)..F(n), eliminando a recomputação exponencial da recursão ingênua.",
  invariant:
    "Ao iniciar a iteração i, todas as posições dp[0..i-1] já armazenam os valores exatos F(0)..F(i-1).",
  complexity: {
    best: "O(n)",
    average: "O(n)",
    worst: "O(n)",
    space: "O(n)",
  },
  pseudocode: [
    "função fibonacciDP(n):",
    "  se n == 0: dp[0] ← 0; retorne 0",
    "  dp[0] ← 0; dp[1] ← 1",
    "  para i de 2 até n faça:",
    "    dp[i] ← dp[i - 1] + dp[i - 2]",
    "  destacar solução ótima F(n) na tabela",
    "  retorne dp[n]",
  ],
  presets: [
    {
      id: "fib-8",
      label: "Padrão F(8)",
      description:
        "Progressão clássica até F(8) = 21 demonstrando reutilização direta de dp[i-1] e dp[i-2].",
      input: { kind: "dp-fib", n: 8 },
    },
    {
      id: "fib-15",
      label: "Intermediário F(15)",
      description:
        "Calcula F(15) = 610 em tempo linear com apenas 16 células tabuladas.",
      input: { kind: "dp-fib", n: 15 },
    },
    {
      id: "fib-20",
      label: "Escala F(20)",
      description:
        "Calcula F(20) = 6765 evitando mais de 21 mil chamadas recursivas redundantes.",
      input: { kind: "dp-fib", n: 20 },
    },
    {
      id: "fib-0",
      label: "Caso base F(0)",
      description: "Caso limite mínimo n = 0 retornando imediatamente F(0) = 0.",
      input: { kind: "dp-fib", n: 0 },
    },
  ],
  benchmarkSizes: [4, 8, 12, 16, 20, 24, 28],
  createBenchmarkInput(size: number): AlgorithmInput {
    const clamped = Math.max(0, Math.min(MAX_FIB_INDEX, Math.trunc(size)));
    return { kind: "dp-fib", n: clamped };
  },
  run(input: AlgorithmInput) {
    if (input.kind !== "dp-fib") {
      throw new Error(
        `Entrada inválida para Fibonacci DP: esperado "dp-fib", recebido "${input.kind}".`
      );
    }

    const n = Math.max(0, Math.min(MAX_FIB_INDEX, Math.trunc(input.n)));
    const colHeaders = Array.from({ length: n + 1 }, (_, idx) => `F(${idx})`);
    const rowHeaders = ["dp"];
    const title = `Tabela de Tabulação Fibonacci (0 .. ${n})`;

    const dp: (number | null)[] = Array.from({ length: n + 1 }, () => null);
    const steps: AlgorithmStep[] = [];
    let comparisons = 0;
    let writes = 0;

    comparisons += 1;
    if (n === 0) {
      dp[0] = 0;
      writes += 1;
      steps.push({
        activeLine: 2,
        narration:
          "Caso base n = 0 detectado: inicializamos dp[0] = 0 sem necessidade de laço iterativo.",
        variables: { n: 0, "dp[0]": 0 },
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
          cells: buildFibRow(dp, { 0: "computing" }),
          summaryBadge: "Caso base F(0)",
        },
      });

      steps.push({
        activeLine: 7,
        narration: "Solução ótima concluída no caso base: F(0) = 0.",
        variables: { n: 0, resultado: 0 },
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
          cells: buildFibRow(dp, { 0: "optimal" }),
          summaryBadge: "F(0) = 0",
        },
      });

      return {
        steps,
        outcome: { kind: "dp-fib-result", n: 0, value: 0 },
      };
    }

    dp[0] = 0;
    dp[1] = 1;
    writes += 2;

    steps.push({
      activeLine: 3,
      narration:
        "Inicializamos os casos base da recorrência: dp[0] = 0 e dp[1] = 1.",
      variables: { n, "dp[0]": 0, "dp[1]": 1 },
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
        cells: buildFibRow(dp, { 0: "computing", 1: "computing" }),
        summaryBadge: "Casos base prontos",
      },
    });

    for (let i = 2; i <= n; i += 1) {
      comparisons += 1;
      const prev1 = dp[i - 1] ?? 0;
      const prev2 = dp[i - 2] ?? 0;
      const sum = prev1 + prev2;
      dp[i] = sum;
      writes += 1;

      steps.push({
        activeLine: 5,
        narration: `Calculamos dp[${i}] = dp[${i - 1}] (${prev1}) + dp[${i - 2}] (${prev2}) = ${sum}, reutilizando os dois subproblemas anteriores em O(1).`,
        variables: {
          n,
          i,
          "dp[i-1]": prev1,
          "dp[i-2]": prev2,
          "dp[i]": sum,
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
          cells: buildFibRow(dp, {
            [i - 2]: "dependency",
            [i - 1]: "dependency",
            [i]: "computing",
          }),
          summaryBadge: `F(${i}) = ${sum}`,
        },
      });
    }

    comparisons += 1;
    const finalValue = dp[n] ?? 0;
    const optimalHighlights: Record<number, DpCellState> = {
      [n]: "optimal",
    };
    if (n >= 2) {
      optimalHighlights[n - 1] = "optimal";
      optimalHighlights[n - 2] = "optimal";
    }

    steps.push({
      activeLine: 7,
      narration:
        n >= 2
          ? `Tabulação encerrada: F(${n}) = ${finalValue} obtido a partir de F(${n - 1}) + F(${n - 2}).`
          : `Tabulação encerrada no caso base: F(1) = ${finalValue}.`,
      variables: { n, resultado: finalValue },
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
        cells: buildFibRow(dp, optimalHighlights),
        summaryBadge: `F(${n}) = ${finalValue}`,
      },
    });

    return {
      steps,
      outcome: { kind: "dp-fib-result", n, value: finalValue },
    };
  },
};
