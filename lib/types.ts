export type AlgorithmCategory =
  | "sorting"
  | "searching"
  | "graphs"
  | "dp"
  | "gulosos"
  | "arvores"
  | "ordem"
  | "fluxo"
  | "estrutura";

export type Discipline = "fpaa" | "grafos";
export type ModuleStatus = "pronto" | "em-construcao";

export const CATEGORY_LABELS: Readonly<Record<AlgorithmCategory, string>> = {
  sorting: "Ordenação",
  searching: "Busca",
  graphs: "Grafos",
  dp: "Programação Dinâmica",
  gulosos: "Gulosos",
  arvores: "Árvores e caminhos mínimos",
  ordem: "Ordem e cores",
  fluxo: "Fluxo e emparelhamento",
  estrutura: "Estrutura",
};

export interface GraphNode {
  readonly id: string;
  readonly label: string;
  readonly x: number;
  readonly y: number;
}

export interface GraphEdge {
  readonly from: string;
  readonly to: string;
  readonly weight: number;
}

export interface KnapsackItem {
  readonly name: string;
  readonly weight: number;
  readonly value: number;
}

export interface Activity {
  readonly name: string;
  readonly start: number;
  readonly end: number;
}

export type MaxMinVersion = 1 | 2 | 3 | 4;

export type AlgorithmInput =
  | { readonly kind: "sorting"; readonly values: readonly number[] }
  | {
      readonly kind: "searching";
      readonly values: readonly number[];
      readonly target: number;
    }
  | {
      readonly kind: "graph";
      readonly nodes: readonly GraphNode[];
      readonly edges: readonly GraphEdge[];
      readonly directed: boolean;
      readonly weighted: boolean;
      readonly startNode: string;
      readonly targetNode: string;
    }
  | { readonly kind: "dp-fib"; readonly n: number }
  | {
      readonly kind: "dp-knapsack";
      readonly capacity: number;
      readonly items: readonly KnapsackItem[];
    }
  | {
      readonly kind: "dp-lcs";
      readonly textA: string;
      readonly textB: string;
    }
  | {
      readonly kind: "maxmin";
      readonly values: readonly number[];
      readonly version: MaxMinVersion;
    }
  | { readonly kind: "activities"; readonly activities: readonly Activity[] }
  | {
      readonly kind: "coins";
      readonly coins: readonly number[];
      readonly amount: number;
    };

export type BarState =
  | "default"
  | "comparing"
  | "swapping"
  | "pivot"
  | "sorted"
  | "subarray";

export interface BarsVisualState {
  readonly kind: "bars";
  readonly values: readonly number[];
  readonly states: readonly BarState[];
  readonly range?: { readonly left: number; readonly right: number };
  readonly legend?: readonly VisualLegendItem[];
}

export type SearchCellState =
  | "default"
  | "checking"
  | "eliminated"
  | "found"
  | "window";

export interface SearchPointer {
  readonly index: number;
  readonly label: string;
}

export interface SearchVisualState {
  readonly kind: "search";
  readonly values: readonly number[];
  readonly target: number;
  readonly states: readonly SearchCellState[];
  readonly pointers: readonly SearchPointer[];
  readonly sortedNote?: string;
  readonly legend?: readonly VisualLegendItem[];
}

export type GraphNodeState =
  | "unvisited"
  | "frontier"
  | "current"
  | "visited"
  | "path"
  | "start"
  | "target";

export type GraphEdgeState =
  | "default"
  | "active"
  | "tree"
  | "path"
  | "relaxed"
  | "saturated"
  | "residual";

export type VisualLegendColor =
  | "amarelo"
  | "rosa"
  | "lilas"
  | "azul"
  | "verde"
  | "laranja"
  | "cinza";

export interface VisualLegendItem {
  readonly cor: VisualLegendColor;
  readonly texto: string;
}

export interface GraphGroup {
  readonly ids: readonly string[];
  readonly label: string;
}

export interface GraphVisualState {
  readonly kind: "graph";
  readonly nodes: readonly GraphNode[];
  readonly edges: readonly GraphEdge[];
  readonly directed: boolean;
  readonly weighted: boolean;
  readonly nodeStates: Readonly<Record<string, GraphNodeState>>;
  readonly edgeStates: Readonly<Record<string, GraphEdgeState>>;
  readonly distances: Readonly<Record<string, number | null>>;
  readonly frontier: readonly string[];
  readonly frontierLabel: string;
  readonly path: readonly string[];
  readonly capacities?: Readonly<Record<string, number>>;
  readonly flows?: Readonly<Record<string, number>>;
  readonly nodeColors?: Readonly<Record<string, number | null>>;
  readonly nodeLabels?: Readonly<Record<string, string>>;
  readonly groups?: readonly GraphGroup[];
  readonly summaryBadge?: string;
  readonly legend?: readonly VisualLegendItem[];
}

export type DpCellState =
  | "empty"
  | "computing"
  | "dependency"
  | "computed"
  | "optimal"
  | "covered";

export interface DpCell {
  readonly value: string | number;
  readonly state: DpCellState;
}

export interface DpTableVisualState {
  readonly kind: "dp-table";
  readonly title: string;
  readonly rowHeaders: readonly string[];
  readonly colHeaders: readonly string[];
  readonly cells: readonly (readonly DpCell[])[];
  readonly summaryBadge?: string;
  readonly legend?: readonly VisualLegendItem[];
}

export interface DuoPanel {
  readonly title: string;
  readonly visual: GraphVisualState;
}

/** Dois grafos lado a lado, para comparar duas estratégias no mesmo passo. */
export interface DuoVisualState {
  readonly kind: "duo";
  readonly panels: readonly [DuoPanel, DuoPanel];
}

export type VisualState =
  | DuoVisualState
  | BarsVisualState
  | SearchVisualState
  | GraphVisualState
  | DpTableVisualState;

export interface StepMetrics {
  readonly comparisons: number;
  readonly writes: number;
  readonly totalOperations: number;
}

export type VariableScalar = string | number | boolean | null;

export interface AlgorithmStep {
  readonly activeLine: number;
  readonly narration: string;
  readonly variables: Readonly<Record<string, VariableScalar>>;
  readonly metrics: StepMetrics;
  readonly visual: VisualState;
}

export type AlgorithmOutcome =
  | { readonly kind: "sorted"; readonly values: readonly number[] }
  | {
      readonly kind: "search-result";
      readonly found: boolean;
      readonly index: number;
      readonly value: number | null;
      readonly searchedArray: readonly number[];
    }
  | {
      readonly kind: "graph-result";
      readonly reachable: boolean;
      readonly visitOrder: readonly string[];
      readonly path: readonly string[];
      readonly totalCost: number | null;
    }
  | { readonly kind: "dp-fib-result"; readonly n: number; readonly value: number }
  | {
      readonly kind: "dp-knapsack-result";
      readonly maxValue: number;
      readonly totalWeight: number;
      readonly selectedItems: readonly string[];
    }
  | {
      readonly kind: "dp-lcs-result";
      readonly length: number;
      readonly subsequence: string;
    }
  | { readonly kind: "maxmin-result"; readonly max: number | null; readonly min: number | null }
  | { readonly kind: "selection-result"; readonly selected: readonly string[] }
  | {
      readonly kind: "fraction-result";
      readonly totalValue: number;
      readonly totalWeight: number;
      readonly taken: readonly { readonly name: string; readonly fraction: number }[];
    }
  | {
      readonly kind: "coins-result";
      readonly possible: boolean;
      readonly amount: number;
      readonly used: readonly number[];
    }
  | {
      readonly kind: "tree-result";
      readonly edges: readonly GraphEdge[];
      readonly totalCost: number;
      readonly spanning: boolean;
    }
  | {
      readonly kind: "distances-result";
      readonly source: string;
      readonly target: string;
      readonly distances: Readonly<Record<string, number | null>>;
      readonly path: readonly string[];
      readonly negativeCycle: boolean;
    }
  | {
      readonly kind: "all-pairs-result";
      readonly ids: readonly string[];
      readonly matrix: readonly (readonly (number | null)[])[];
      readonly negativeCycle: boolean;
    }
  | {
      readonly kind: "topological-result";
      readonly hasCycle: boolean;
      readonly kahn: readonly string[];
      readonly dfs: readonly string[];
    }
  | {
      readonly kind: "coloring-result";
      readonly colors: Readonly<Record<string, number>>;
      readonly count: number;
    }
  | {
      readonly kind: "flow-result";
      readonly value: number;
      readonly flows: Readonly<Record<string, number>>;
      readonly sourceSide: readonly string[];
    }
  | {
      readonly kind: "matching-result";
      readonly pairs: readonly (readonly [string, string])[];
      readonly perfect: boolean;
    };

export interface AlgorithmRunOutput {
  readonly steps: readonly AlgorithmStep[];
  readonly outcome: AlgorithmOutcome;
}

export interface AlgorithmTrace {
  readonly steps: readonly AlgorithmStep[];
  readonly outcome: AlgorithmOutcome;
  readonly totalOperations: number;
  readonly truncated: boolean;
}

export interface AlgorithmPreset {
  readonly id: string;
  readonly label: string;
  readonly description: string;
  readonly input: AlgorithmInput;
}

export interface ComplexitySpec {
  readonly best: string;
  readonly average: string;
  readonly worst: string;
  readonly space: string;
  readonly stable?: boolean;
}

/** O que a aula deixa o estudante mudar em um módulo de grafo. */
export interface GraphEditor {
  readonly start: boolean;
  readonly target: boolean;
  readonly allowNegative?: boolean;
}

export interface AlgorithmModule {
  readonly slug: string;
  readonly name: string;
  readonly category: AlgorithmCategory;
  readonly status: ModuleStatus;
  readonly disciplines: readonly Discipline[];
  readonly inputKind: AlgorithmInput["kind"];
  readonly graphEditor?: GraphEditor;
  readonly summary: string;
  readonly invariant: string;
  readonly complexity: ComplexitySpec;
  readonly pseudocode: readonly string[];
  readonly presets: readonly [AlgorithmPreset, ...AlgorithmPreset[]];
  readonly benchmarkSizes: readonly number[];
  createBenchmarkInput(size: number): AlgorithmInput;
  run(input: AlgorithmInput): AlgorithmRunOutput;
}

export interface BenchmarkSeriesPoint {
  readonly size: number;
  readonly operations: number;
  readonly comparisons: number;
  readonly writes: number;
}

export interface BenchmarkSeries {
  readonly slug: string;
  readonly name: string;
  readonly complexityWorst: string;
  readonly points: readonly BenchmarkSeriesPoint[];
}
