import type { AlgorithmCategory, AlgorithmModule } from "./types";
import { sortingAlgorithms } from "./algorithms/sorting";
import { searchingAlgorithms } from "./algorithms/searching";
import { graphAlgorithms } from "./algorithms/graphs";
import { dpAlgorithms } from "./algorithms/dp";
import { fpaaExtraAlgorithms } from "./algorithms/fpaa";
import { greedyAlgorithms } from "./algorithms/gulosos";
import { treeAlgorithms } from "./algorithms/arvores";
import { orderAlgorithms } from "./algorithms/ordem";
import { flowAlgorithms } from "./algorithms/fluxo";

export interface RegisteredCatalog {
  readonly modules: readonly AlgorithmModule[];
  readonly errors: readonly string[];
}

function validateModuleMetadata(mod: unknown): mod is AlgorithmModule {
  if (typeof mod !== "object" || mod === null) return false;
  if (!("slug" in mod) || typeof mod.slug !== "string" || mod.slug.length === 0)
    return false;
  if (!("name" in mod) || typeof mod.name !== "string" || mod.name.length === 0)
    return false;
  if (
    !("pseudocode" in mod) ||
    !Array.isArray(mod.pseudocode) ||
    mod.pseudocode.length === 0
  )
    return false;
  if (
    !("presets" in mod) ||
    !Array.isArray(mod.presets) ||
    mod.presets.length === 0
  )
    return false;
  if (!("run" in mod) || typeof mod.run !== "function") return false;
  return true;
}

export function getCatalog(): RegisteredCatalog {
  const rawGroups: readonly (readonly AlgorithmModule[])[] = [
    sortingAlgorithms,
    searchingAlgorithms,
    graphAlgorithms,
    dpAlgorithms,
    fpaaExtraAlgorithms,
    greedyAlgorithms,
    treeAlgorithms,
    orderAlgorithms,
    flowAlgorithms,
  ];

  const valid: AlgorithmModule[] = [];
  const errors: string[] = [];
  const seenSlugs = new Set<string>();

  for (const group of rawGroups) {
    for (const candidate of group) {
      if (!validateModuleMetadata(candidate)) {
        errors.push("Módulo inválido ignorado durante o carregamento do catálogo.");
        continue;
      }
      if (seenSlugs.has(candidate.slug)) {
        errors.push(`Slug duplicado ignorado: ${candidate.slug}`);
        continue;
      }
      seenSlugs.add(candidate.slug);
      valid.push(candidate);
    }
  }

  return { modules: valid, errors };
}

export function getAllAlgorithms(): readonly AlgorithmModule[] {
  return getCatalog().modules;
}

export function getAlgorithmBySlug(slug: string): AlgorithmModule | undefined {
  return getCatalog().modules.find((m) => m.slug === slug);
}

export function getAlgorithmsByCategory(
  category: AlgorithmCategory
): readonly AlgorithmModule[] {
  return getCatalog().modules.filter((m) => m.category === category);
}
