import type { AlgorithmInput, KnapsackItem } from "./types";

export const MAX_ARRAY_ITEMS = 36;
export const MIN_NUMBER_VALUE = -999;
export const MAX_NUMBER_VALUE = 999;
export const MAX_FIB_N = 30;
export const MAX_KNAPSACK_CAPACITY = 24;
export const MAX_KNAPSACK_ITEMS = 8;
export const MAX_LCS_LENGTH = 14;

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
  if (trimmed === "" || !/^[+-]?\d+(\.\d+)?$/.test(trimmed)) {
    return {
      ok: false,
      error: "Informe um número alvo válido para a busca (ex.: 23 ou -5).",
    };
  }
  const num = Number(trimmed);
  if (!Number.isFinite(num)) {
    return { ok: false, error: "Número alvo fora do intervalo suportado." };
  }
  const value = Math.max(
    MIN_NUMBER_VALUE,
    Math.min(MAX_NUMBER_VALUE, Math.round(num))
  );
  const adjustment = adjustmentWarning(trimmed, value);
  return {
    ok: true,
    value,
    warning: adjustment
      ? `Valor ajustado para inteiro entre ${MIN_NUMBER_VALUE} e ${MAX_NUMBER_VALUE}: ${adjustment}.`
      : undefined,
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
    warning: joinWarnings(listRes.warning, targetRes.warning),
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
