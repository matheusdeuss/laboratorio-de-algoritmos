import { getAlgorithmBySlug, getAllAlgorithms } from "./registry";
import type {
  AlgorithmInput,
  AlgorithmModule,
  AlgorithmOutcome,
  AlgorithmPreset,
} from "./types";

export interface ArenaProblem {
  readonly id: string;
  readonly nome: string;
  readonly slugs: readonly string[];
}

/* Só entram no duelo algoritmos que resolvem o mesmo problema. */
export const ARENA_PROBLEMS: readonly ArenaProblem[] = [
  {
    id: "ordenar",
    nome: "Ordenar um vetor",
    slugs: ["bubble-sort", "merge-sort", "quick-sort"],
  },
  {
    id: "buscar",
    nome: "Achar um valor",
    slugs: ["linear-search", "binary-search", "jump-search"],
  },
  {
    id: "caminho",
    nome: "Chegar a um vértice",
    slugs: ["bfs", "dfs", "dijkstra"],
  },
  {
    id: "caminho-minimo",
    nome: "Caminho mínimo",
    slugs: ["dijkstra", "bellman-ford"],
  },
  {
    id: "arvore-minima",
    nome: "Árvore geradora mínima",
    slugs: ["prim", "kruskal"],
  },
  {
    id: "coloracao",
    nome: "Colorir um grafo",
    slugs: ["coloracao-gulosa", "welsh-powell"],
  },
  {
    id: "fluxo-maximo",
    nome: "Fluxo máximo",
    slugs: ["ford-fulkerson", "edmonds-karp"],
  },
  {
    id: "troco",
    nome: "Dar o troco",
    slugs: ["troco-guloso", "troco-minimo"],
  },
];

export function getArenaProblems(): readonly ArenaProblem[] {
  const prontos = new Set(
    getAllAlgorithms()
      .filter((mod) => mod.status === "pronto")
      .map((mod) => mod.slug)
  );
  return ARENA_PROBLEMS.map((problema) => ({
    ...problema,
    slugs: problema.slugs.filter((slug) => prontos.has(slug)),
  })).filter((problema) => problema.slugs.length > 1);
}

export function getArenaProblem(id: string): ArenaProblem | undefined {
  return getArenaProblems().find((problema) => problema.id === id);
}

export function getArenaModule(slug: string): AlgorithmModule | undefined {
  const mod = getAlgorithmBySlug(slug);
  return mod?.status === "pronto" ? mod : undefined;
}

/** Duas execuções só podem ser comparadas se recebem exatamente a mesma entrada. */
export function mesmaEntrada(
  a: AlgorithmModule,
  b: AlgorithmModule,
  entradaA: AlgorithmInput,
  entradaB: AlgorithmInput
): boolean {
  if (a.inputKind !== b.inputKind) return false;
  return JSON.stringify(entradaA) === JSON.stringify(entradaB);
}

const REQUIRES_SORTED_SEARCH = new Set(["binary-search", "jump-search"]);

/** Escolhe presets compatíveis com as pré-condições dos dois algoritmos. */
export function getArenaPresets(
  modA: AlgorithmModule,
  modB: AlgorithmModule
): readonly AlgorithmPreset[] {
  if (
    modA.inputKind === "searching" &&
    !REQUIRES_SORTED_SEARCH.has(modA.slug) &&
    REQUIRES_SORTED_SEARCH.has(modB.slug)
  ) {
    return modB.presets;
  }
  return modA.presets;
}

/** Garante que ambos os algoritmos recebam a mesma entrada já válida para suas pré-condições. */
export function normalizeArenaInput(
  modA: AlgorithmModule,
  modB: AlgorithmModule,
  input: AlgorithmInput
): AlgorithmInput {
  if (
    input.kind === "searching" &&
    (REQUIRES_SORTED_SEARCH.has(modA.slug) ||
      REQUIRES_SORTED_SEARCH.has(modB.slug))
  ) {
    return {
      ...input,
      values: [...input.values].sort((x, y) => x - y),
    };
  }
  return input;
}

export function outcomeSolved(outcome: AlgorithmOutcome): boolean {
  switch (outcome.kind) {
    case "coins-result":
      return outcome.possible;
    case "graph-result":
      return outcome.reachable;
    case "distances-result":
      return !outcome.negativeCycle && outcome.path.length > 0;
    default:
      return true;
  }
}

export type ArenaVerdict =
  | {
      readonly kind: "only-solved";
      readonly winner: AlgorithmModule;
      readonly loser: AlgorithmModule;
      readonly winnerOps: number;
      readonly loserOps: number;
    }
  | {
      readonly kind: "neither-solved";
      readonly totalA: number;
      readonly totalB: number;
    }
  | {
      readonly kind: "tie";
      readonly total: number;
    }
  | {
      readonly kind: "won";
      readonly winner: AlgorithmModule;
      readonly loser: AlgorithmModule;
      readonly winnerOps: number;
      readonly loserOps: number;
    };

export function evaluateArenaVerdict(
  modA: AlgorithmModule,
  outcomeA: AlgorithmOutcome,
  totalA: number,
  modB: AlgorithmModule,
  outcomeB: AlgorithmOutcome,
  totalB: number
): ArenaVerdict {
  const solvedA = outcomeSolved(outcomeA);
  const solvedB = outcomeSolved(outcomeB);

  if (solvedA && !solvedB) {
    return {
      kind: "only-solved",
      winner: modA,
      loser: modB,
      winnerOps: totalA,
      loserOps: totalB,
    };
  }
  if (!solvedA && solvedB) {
    return {
      kind: "only-solved",
      winner: modB,
      loser: modA,
      winnerOps: totalB,
      loserOps: totalA,
    };
  }
  if (!solvedA && !solvedB) {
    return { kind: "neither-solved", totalA, totalB };
  }
  if (totalA === totalB) {
    return { kind: "tie", total: totalA };
  }
  return totalA < totalB
    ? {
        kind: "won",
        winner: modA,
        loser: modB,
        winnerOps: totalA,
        loserOps: totalB,
      }
    : {
        kind: "won",
        winner: modB,
        loser: modA,
        winnerOps: totalB,
        loserOps: totalA,
      };
}