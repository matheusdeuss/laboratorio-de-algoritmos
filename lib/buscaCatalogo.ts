import { getCatalog, TRACKS } from "./catalog";
import {
  filtrarSugestoes,
  MAX_SEARCH_SUGGESTIONS,
  normalizarBusca,
  type SearchableLesson,
  type SearchSuggestion,
} from "./busca";

/** Builds the searchable list from the same catalog source used by /trilhas, restricted to ready lessons. */
export function obterItensBuscaProntos(): readonly SearchableLesson[] {
  const trackNames = new Map(TRACKS.map((track) => [track.id, track.nome]));
  return getCatalog({ apenasProntos: true }).map((entry) => {
    const nomesTrilhas = entry.trilhas
      .map((id) => trackNames.get(id) ?? "")
      .filter(Boolean);
    const trilhaPrincipal = nomesTrilhas[0] ?? "";
    const extras = ["bfs", "dfs", "dijkstra"].includes(entry.slug)
      ? "menor caminho"
      : "";
    return {
      slug: entry.slug,
      nome: entry.nome,
      trilha: trilhaPrincipal,
      href: `/aula/${entry.slug}`,
      textoBusca: normalizarBusca(
        `${entry.nome} ${entry.slug} ${entry.texto} ${nomesTrilhas.join(" ")} ${extras}`
      ),
    };
  });
}

export function buscarAlgoritmos(
  consulta: string,
  limite = MAX_SEARCH_SUGGESTIONS
): readonly SearchSuggestion[] {
  return filtrarSugestoes(obterItensBuscaProntos(), consulta, limite);
}
