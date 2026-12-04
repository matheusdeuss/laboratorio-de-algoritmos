import type {
  AlgorithmInput,
  AlgorithmModule,
  AlgorithmStep,
  AlgorithmTrace,
  BenchmarkSeries,
  BenchmarkSeriesPoint,
} from "./types";

export const MAX_TRACE_STEPS = 2500;

export type SafeRunResult =
  | { readonly ok: true; readonly trace: AlgorithmTrace }
  | { readonly ok: false; readonly error: string };

export function cloneAlgorithmInput(input: AlgorithmInput): AlgorithmInput {
  switch (input.kind) {
    case "sorting":
      return { kind: "sorting", values: [...input.values] };
    case "searching":
      return {
        kind: "searching",
        values: [...input.values],
        target: input.target,
      };
    case "maxmin":
      return { kind: "maxmin", version: input.version, values: [...input.values] };
    case "activities":
      return { kind: "activities", activities: input.activities.map((item) => ({ ...item })) };
    case "coins":
      return { kind: "coins", amount: input.amount, coins: [...input.coins] };
    case "graph":
      return {
        kind: "graph",
        nodes: input.nodes.map((n) => ({ ...n })),
        edges: input.edges.map((e) => ({ ...e })),
        directed: input.directed,
        weighted: input.weighted,
        startNode: input.startNode,
        targetNode: input.targetNode,
      };
    case "dp-fib":
      return { kind: "dp-fib", n: input.n };
    case "dp-knapsack":
      return {
        kind: "dp-knapsack",
        capacity: input.capacity,
        items: input.items.map((item) => ({ ...item })),
      };
    case "dp-lcs":
      return { kind: "dp-lcs", textA: input.textA, textB: input.textB };
    default: {
      const _exhaustive: never = input;
      return _exhaustive;
    }
  }
}

function clampActiveLine(line: number, totalLines: number): number {
  if (!Number.isFinite(line) || totalLines <= 0) {
    return 1;
  }
  const rounded = Math.trunc(line);
  if (rounded < 1) return 1;
  if (rounded > totalLines) return totalLines;
  return rounded;
}

export function runAlgorithmSafely(
  mod: AlgorithmModule,
  rawInput: AlgorithmInput
): SafeRunResult {
  try {
    if (rawInput.kind !== mod.inputKind) {
      return {
        ok: false,
        error: `Entrada incompatível para ${mod.name}: esperado "${mod.inputKind}", recebido "${rawInput.kind}".`,
      };
    }

    const cloned = cloneAlgorithmInput(rawInput);
    const output = mod.run(cloned);

    if (output.steps.length === 0) {
      return {
        ok: false,
        error: `O módulo "${mod.name}" não gerou passos de execução.`,
      };
    }

    const totalLines = mod.pseudocode.length;
    const normalizedSteps: AlgorithmStep[] = output.steps.map((step) => ({
      ...step,
      activeLine: clampActiveLine(step.activeLine, totalLines),
    }));

    const lastStep = normalizedSteps[normalizedSteps.length - 1];
    const totalOperations = lastStep ? lastStep.metrics.totalOperations : 0;

    if (normalizedSteps.length > MAX_TRACE_STEPS && lastStep) {
      const capped = [
        ...normalizedSteps.slice(0, MAX_TRACE_STEPS - 1),
        lastStep,
      ];
      return {
        ok: true,
        trace: {
          steps: capped,
          outcome: output.outcome,
          totalOperations,
          truncated: true,
        },
      };
    }

    return {
      ok: true,
      trace: {
        steps: normalizedSteps,
        outcome: output.outcome,
        totalOperations,
        truncated: false,
      },
    };
  } catch (err: unknown) {
    const detail =
      err instanceof Error ? err.message : "Falha inesperada no módulo.";
    return {
      ok: false,
      error: `Módulo "${mod.name}" isolado após erro: ${detail}`,
    };
  }
}

export function computeBenchmarkSeries(
  modules: readonly AlgorithmModule[]
): readonly BenchmarkSeries[] {
  const series: BenchmarkSeries[] = [];

  for (const mod of modules) {
    const points: BenchmarkSeriesPoint[] = [];
    for (const size of mod.benchmarkSizes) {
      try {
        const input = mod.createBenchmarkInput(size);
        const result = runAlgorithmSafely(mod, input);
        if (result.ok) {
          const finalStep =
            result.trace.steps[result.trace.steps.length - 1];
          points.push({
            size,
            operations: result.trace.totalOperations,
            comparisons: finalStep ? finalStep.metrics.comparisons : 0,
            writes: finalStep ? finalStep.metrics.writes : 0,
          });
        }
      } catch {
        // Isolate faulty benchmark point without crashing peer modules
      }
    }

    if (points.length > 0) {
      series.push({
        slug: mod.slug,
        name: mod.name,
        complexityWorst: mod.complexity.worst,
        points,
      });
    }
  }

  return series;
}
