import { getAlgorithmBySlug, getAllAlgorithms } from "./registry";
import type { AlgorithmInput, AlgorithmModule } from "./types";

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