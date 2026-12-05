import { circleNodes } from "./algorithms/shared";
import type { Activity, AlgorithmInput, GraphEdge, GraphEditor, GraphNode, KnapsackItem } from "./types";

export const MAX_ARRAY_ITEMS = 36;
export const MIN_NUMBER_VALUE = -999;
export const MAX_NUMBER_VALUE = 999;
export const MAX_FIB_N = 30;
export const MAX_KNAPSACK_CAPACITY = 24;
export const MAX_KNAPSACK_ITEMS = 8;
export const MAX_LCS_LENGTH = 14;
export const MAX_COINS = 8;
export const MAX_COIN_VALUE = 100;
export const MAX_COIN_AMOUNT = 40;
export const MAX_ACTIVITIES = 10;
export const MAX_ACTIVITY_HOUR = 24;
export const MAX_GRAPH_NODES = 10;
export const MAX_GRAPH_EDGES = 20;
export const MAX_EDGE_WEIGHT = 99;

export type ParseResult<T> =
  | { readonly ok: true; readonly value: T; readonly warning?: string }
  | { readonly ok: false; readonly error: string };

function adjustmentWarning(raw: string, value: number): string | undefined {
  const parsed = Number(raw);
  if (!raw.includes(".") && Number.isInteger(parsed) && parsed === value) {
    return undefined;
  }
  return `${raw} → ${value}`;
}

function joinWarnings(...warnings: readonly (string | undefined)[]): string | undefined {
  const notes = warnings.filter((warning): warning is string => Boolean(warning));
  return notes.length > 0 ? notes.join(" ") : undefined;
}

export function parseNumberList(raw: string): ParseResult<readonly number[]> {
  const trimmed = raw.trim();
  if (trimmed === "") {
    return { ok: true, value: [] };
  }

  const tokens = trimmed.split(/[\s,;]+/).filter((t) => t.length > 0);
  const parsed: number[] = [];
  const adjusted: string[] = [];

  for (const token of tokens) {
    if (!/^[+-]?\d+(\.\d+)?$/.test(token)) {
      return {
        ok: false,
        error: `Valor inválido "${token}". Digite apenas números separados por vírgula ou espaço (ex.: 14, -3, 8, 0, 5).`,
      };
    }
    const num = Number(token);
    if (!Number.isFinite(num)) {
      return {
        ok: false,
        error: `Número fora do intervalo suportado: "${token}".`,
      };
    }
    const clamped = Math.max(
      MIN_NUMBER_VALUE,
      Math.min(MAX_NUMBER_VALUE, Math.round(num))
    );
    parsed.push(clamped);
    const adjustment = adjustmentWarning(token, clamped);
    if (adjustment) adjusted.push(adjustment);
  }

  const adjustmentNotice =
    adjusted.length > 0
      ? `Valores ajustados para inteiros entre ${MIN_NUMBER_VALUE} e ${MAX_NUMBER_VALUE}: ${adjusted.join(", ")}.`
      : undefined;

  if (parsed.length > MAX_ARRAY_ITEMS) {
    return {
      ok: true,
      value: parsed.slice(0, MAX_ARRAY_ITEMS),
      warning: joinWarnings(
        adjustmentNotice,
        `Entrada limitada aos primeiros ${MAX_ARRAY_ITEMS} itens para manter a animação fluida.`
      ),
    };
  }

  return { ok: true, value: parsed, warning: adjustmentNotice };
}

export function parseTargetNumber(raw: string): ParseResult<number> {
  const trimmed = raw.trim();
  if (trimmed === "" || !/^[+-]?\d+$/.test(trimmed)) {
    return {
      ok: false,
      error: `Informe um número alvo inteiro entre ${MIN_NUMBER_VALUE} e ${MAX_NUMBER_VALUE} (ex.: 23 ou -5).`,
    };
  }
  const num = Number(trimmed);
  if (
    !Number.isFinite(num) ||
    !Number.isInteger(num) ||
    num < MIN_NUMBER_VALUE ||
    num > MAX_NUMBER_VALUE
  ) {
    return {
      ok: false,
      error: `Número alvo fora do intervalo suportado (${MIN_NUMBER_VALUE} a ${MAX_NUMBER_VALUE}).`,
    };
  }
  return {
    ok: true,
    value: num === 0 ? 0 : num,
  };
}

export function parseSortingInput(rawList: string): ParseResult<AlgorithmInput> {
  const res = parseNumberList(rawList);
  if (!res.ok) return res;
  return {
    ok: true,
    value: { kind: "sorting", values: res.value },
    warning: res.warning,
  };
}

export function parseSearchingInput(
  rawList: string,
  rawTarget: string
): ParseResult<AlgorithmInput> {
  const listRes = parseNumberList(rawList);
  if (!listRes.ok) return listRes;
  const targetRes = parseTargetNumber(rawTarget);
  if (!targetRes.ok) return targetRes;
  return {
    ok: true,
    value: {
      kind: "searching",
      values: listRes.value,
      target: targetRes.value,
    },
    warning: listRes.warning,
  };
}

export function parseFibInput(rawN: string): ParseResult<AlgorithmInput> {
  const trimmed = rawN.trim();
  if (trimmed === "" || !/^[+-]?\d+$/.test(trimmed)) {
    return {
      ok: false,
      error: `Informe um inteiro entre 0 e ${MAX_FIB_N} para calcular F(n).`,
    };
  }
  const num = Number(trimmed);
  if (num < 0) {
    return {
      ok: false,
      error: "Fibonacci não aceita índice negativo. Use um inteiro >= 0.",
    };
  }
  if (num > MAX_FIB_N) {
    return {
      ok: true,
      value: { kind: "dp-fib", n: MAX_FIB_N },
      warning: `Valor ajustado para n = ${MAX_FIB_N} para preservar a visualização passo a passo.`,
    };
  }
  return { ok: true, value: { kind: "dp-fib", n: num } };
}

export function parseKnapsackInput(
  rawCapacity: string,
  rawItems: string
): ParseResult<AlgorithmInput> {
  const capTrimmed = rawCapacity.trim();
  if (capTrimmed === "" || !/^[+-]?\d+$/.test(capTrimmed)) {
    return {
      ok: false,
      error: `Capacidade inválida. Digite um inteiro entre 0 e ${MAX_KNAPSACK_CAPACITY}.`,
    };
  }
  const rawCap = Number(capTrimmed);
  if (rawCap < 0) {
    return { ok: false, error: "A capacidade da mochila não pode ser negativa." };
  }
  let warning: string | undefined;
  const capacity = Math.min(MAX_KNAPSACK_CAPACITY, rawCap);
  if (rawCap > MAX_KNAPSACK_CAPACITY) {
    warning = `Capacidade limitada a ${MAX_KNAPSACK_CAPACITY} para manter a matriz legível.`;
  }

  const trimmedItems = rawItems.trim();
  if (trimmedItems === "") {
    return {
      ok: true,
      value: { kind: "dp-knapsack", capacity, items: [] },
      warning,
    };
  }

  // Format: Nome:peso:valor separated by commas or newlines, e.g. "Câmera:3:12, Livro:2:7"
  const entries = trimmedItems
    .split(/[\n,;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  const items: KnapsackItem[] = [];
  for (const entry of entries) {
    const parts = entry.split(":").map((p) => p.trim());
    if (parts.length !== 3) {
      return {
        ok: false,
        error: `Item inválido "${entry}". Use o formato Nome:peso:valor (ex.: Câmera:3:12, Livro:2:7).`,
      };
    }
    const [name, wStr, vStr] = parts;
    if (
      !name ||
      !wStr ||
      !vStr ||
      !/^\d+$/.test(wStr) ||
      !/^\d+$/.test(vStr) ||
      Number(wStr) < 1
    ) {
      return {
        ok: false,
        error: `Peso (>= 1) e valor (>= 0) devem ser inteiros válidos em "${entry}" (ex.: Câmera:3:12).`,
      };
    }
    const weight = Math.max(1, Math.min(MAX_KNAPSACK_CAPACITY, Number(wStr)));
    const value = Math.max(0, Math.min(999, Number(vStr)));
    items.push({ name: name.slice(0, 18), weight, value });
  }

  if (items.length > MAX_KNAPSACK_ITEMS) {
    const capNote = `Lista limitada aos primeiros ${MAX_KNAPSACK_ITEMS} itens.`;
    warning = warning ? `${warning} ${capNote}` : capNote;
    return {
      ok: true,
      value: {
        kind: "dp-knapsack",
        capacity,
        items: items.slice(0, MAX_KNAPSACK_ITEMS),
      },
      warning,
    };
  }

  return {
    ok: true,
    value: { kind: "dp-knapsack", capacity, items },
    warning,
  };
}

export function parseLcsInput(
  rawA: string,
  rawB: string
): ParseResult<AlgorithmInput> {
  const cleanA = rawA.trim().toUpperCase();
  const cleanB = rawB.trim().toUpperCase();

  let warning: string | undefined;
  const textA = cleanA.slice(0, MAX_LCS_LENGTH);
  const textB = cleanB.slice(0, MAX_LCS_LENGTH);

  if (cleanA.length > MAX_LCS_LENGTH || cleanB.length > MAX_LCS_LENGTH) {
    warning = `Strings truncadas em ${MAX_LCS_LENGTH} caracteres para manter a tabela de programação dinâmica legível.`;
  }

  return {
    ok: true,
    value: { kind: "dp-lcs", textA, textB },
    warning,
  };
}

const tokens = (raw: string): string[] => raw.split(/[,;\n]+/).map((t) => t.trim()).filter(Boolean);

export function parseMaxMinInput(rawList: string, rawVersion: string): ParseResult<AlgorithmInput> {
  const list = parseNumberList(rawList);
  if (!list.ok) return list;
  const version = Number(rawVersion);
  if (version !== 1 && version !== 2 && version !== 3 && version !== 4) {
    return { ok: false, error: "Escolha a versão 1, 2, 3 ou 4." };
  }
  return { ok: true, value: { kind: "maxmin", values: list.value, version }, warning: list.warning };
}

export function parseCoinsInput(rawCoins: string, rawAmount: string): ParseResult<AlgorithmInput> {
  const parts = rawCoins.split(/[\s,;]+/).filter(Boolean);
  if (parts.length === 0 || parts.some((t) => !/^\d+$/.test(t) || Number(t) < 1 || Number(t) > MAX_COIN_VALUE)) {
    return { ok: false, error: `Informe moedas inteiras de 1 a ${MAX_COIN_VALUE} (ex.: 1, 3, 4).` };
  }
  const coins = [...new Set(parts.map(Number))];
  if (coins.length > MAX_COINS) return { ok: false, error: `Use no máximo ${MAX_COINS} moedas diferentes.` };
  const amount = rawAmount.trim();
  if (!/^\d+$/.test(amount) || Number(amount) > MAX_COIN_AMOUNT) {
    return { ok: false, error: `O valor do troco é um inteiro de 0 a ${MAX_COIN_AMOUNT}.` };
  }
  return { ok: true, value: { kind: "coins", coins, amount: Number(amount) } };
}

export function parseActivitiesInput(raw: string): ParseResult<AlgorithmInput> {
  const activities: Activity[] = [];
  for (const entry of tokens(raw)) {
    const match = /^([^:]{1,12}):\s*(\d+)\s*-\s*(\d+)$/.exec(entry);
    const start = Number(match?.[2]);
    const end = Number(match?.[3]);
    if (!match || start >= end || end > MAX_ACTIVITY_HOUR) {
      return { ok: false, error: `Atividade inválida "${entry}". Use Nome:início-fim, com horas de 0 a ${MAX_ACTIVITY_HOUR} (ex.: A:1-4, B:3-5).` };
    }
    activities.push({ name: (match[1] ?? "").trim(), start, end });
  }
  if (activities.length === 0) {
    return { ok: false, error: "Informe pelo menos uma atividade no formato Nome:início-fim (ex.: A:1-4, B:3-5)." };
  }
  if (activities.length > MAX_ACTIVITIES) return { ok: false, error: `Use no máximo ${MAX_ACTIVITIES} atividades.` };
  return { ok: true, value: { kind: "activities", activities } };
}

export function formatEdges(edges: readonly GraphEdge[], nodes: readonly GraphNode[], directed: boolean, weighted: boolean): string {
  const used = new Set(edges.flatMap((e) => [e.from, e.to]));
  return [
    ...edges.map((e) => `${e.from}${directed ? ">" : "-"}${e.to}${weighted ? `:${e.weight}` : ""}`),
    ...nodes.filter((n) => !used.has(n.id)).map((n) => n.id),
  ].join(", ");
}

/** Lê "A-B:4, B>C:2, D". Mantém as posições quando os vértices não mudam. */
export function parseGraphInput(
  base: Extract<AlgorithmInput, { kind: "graph" }>,
  rawEdges: string,
  editor: GraphEditor
): ParseResult<AlgorithmInput> {
  const ids = new Set<string>();
  const edges: GraphEdge[] = [];
  const seen = new Set<string>();
  const example = `A${base.directed ? ">" : "-"}B${base.weighted ? ":4" : ""}`;
  for (const entry of tokens(rawEdges)) {
    const match = /^([A-Za-z0-9]{1,3})(?:\s*(?:->|>|-|→|–)\s*([A-Za-z0-9]{1,3})(?:\s*:\s*(-?\d+))?)?$/.exec(entry);
    if (!match) return { ok: false, error: `Ligação inválida "${entry}". Escreva como ${example}.` };
    const from = (match[1] ?? "").toUpperCase();
    ids.add(from);
    if (match[2] === undefined) continue;
    const to = match[2].toUpperCase();
    ids.add(to);
    if (from === to) return { ok: false, error: `"${entry}" liga um vértice a ele mesmo.` };
    if (base.weighted && match[3] === undefined) return { ok: false, error: `Falta o peso em "${entry}". Escreva como ${example}.` };
    const weight = match[3] === undefined ? 1 : Number(match[3]);
    if (Math.abs(weight) > MAX_EDGE_WEIGHT || (weight < 0 && !editor.allowNegative)) {
      return { ok: false, error: `Peso fora do limite em "${entry}": use de ${editor.allowNegative ? -MAX_EDGE_WEIGHT : 0} a ${MAX_EDGE_WEIGHT}.` };
    }
    const key = base.directed ? `${from}>${to}` : [from, to].sort().join("-");
    if (seen.has(key)) return { ok: false, error: `A ligação "${entry}" aparece duas vezes.` };
    seen.add(key);
    edges.push({ from, to, weight });
  }
  if (ids.size < 2) return { ok: false, error: `Informe pelo menos uma ligação, como ${example}.` };
  if (ids.size > MAX_GRAPH_NODES || edges.length > MAX_GRAPH_EDGES) {
    return { ok: false, error: `Use no máximo ${MAX_GRAPH_NODES} vértices e ${MAX_GRAPH_EDGES} ligações.` };
  }
  const sorted = [...ids].sort();
  const same = base.nodes.length === ids.size && base.nodes.every((n) => ids.has(n.id));
  const nodes = same ? base.nodes : circleNodes(sorted);
  const pick = (id: string, fallback: string): string => (ids.has(id) ? id : fallback);
  return {
    ok: true,
    value: {
      ...base,
      nodes,
      edges,
      startNode: pick(base.startNode, sorted[0] ?? ""),
      targetNode: pick(base.targetNode, sorted[sorted.length - 1] ?? ""),
    },
  };
}
