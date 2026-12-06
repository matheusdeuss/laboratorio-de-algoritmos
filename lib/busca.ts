export const MAX_SEARCH_SUGGESTIONS = 6;

export interface SearchableLesson {
  readonly slug: string;
  readonly nome: string;
  readonly trilha: string;
  readonly href: string;
  readonly textoBusca: string;
}

export interface SearchSuggestion {
  readonly slug: string;
  readonly nome: string;
  readonly trilha: string;
  readonly href: string;
}

export function normalizarBusca(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function filtrarSugestoes(
  itens: readonly SearchableLesson[],
  consultaBruta: string,
  limite = MAX_SEARCH_SUGGESTIONS
): readonly SearchSuggestion[] {
  const consulta = normalizarBusca(consultaBruta.trim());
  if (!consulta || limite <= 0) return [];

  const scored: Array<{
    readonly item: SearchableLesson;
    readonly rank: number;
    readonly index: number;
  }> = [];

  itens.forEach((item, index) => {
    if (!item.textoBusca.includes(consulta)) return;
    const nomeNorm = normalizarBusca(item.nome);
    const slugNorm = normalizarBusca(item.slug);
    let rank = 2;
    if (nomeNorm.startsWith(consulta)) {
      rank = 0;
    } else if (nomeNorm.includes(consulta) || slugNorm.includes(consulta)) {
      rank = 1;
    }
    scored.push({ item, rank, index });
  });

  scored.sort((a, b) => a.rank - b.rank || a.index - b.index);

  return scored.slice(0, limite).map(({ item }) => ({
    slug: item.slug,
    nome: item.nome,
    trilha: item.trilha,
    href: item.href,
  }));
}

export interface ShortcutTargetLike {
  readonly tagName?: string;
  readonly isContentEditable?: boolean;
  readonly closest?: (selector: string) => unknown;
}

export interface ShortcutKeyLike {
  readonly key: string;
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
  readonly altKey: boolean;
}

const EDITABLE_TAGS = new Set(["INPUT", "TEXTAREA", "SELECT"]);

/** Returns true only when '/' is pressed without modifiers and outside editable controls. */
export function podeAtalhoBusca(
  alvo: ShortcutTargetLike | null | undefined,
  evento: ShortcutKeyLike
): boolean {
  if (evento.key !== "/") return false;
  if (evento.ctrlKey || evento.metaKey || evento.altKey) return false;
  if (!alvo) return true;
  if (alvo.tagName && EDITABLE_TAGS.has(alvo.tagName.toUpperCase())) {
    return false;
  }
  if (alvo.isContentEditable) return false;
  if (
    typeof alvo.closest === "function" &&
    alvo.closest("[contenteditable=''], [contenteditable='true']")
  ) {
    return false;
  }
  return true;
}

export function proximoIndiceSugestao(
  atual: number,
  total: number,
  direcao: "down" | "up"
): number {
  if (total <= 0) return -1;
  if (atual < 0 || atual >= total) {
    return direcao === "down" ? 0 : total - 1;
  }
  return direcao === "down" ? (atual + 1) % total : (atual - 1 + total) % total;
}
