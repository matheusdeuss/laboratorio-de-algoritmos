import type { AlgorithmModule, AlgorithmPreset, BarState, MaxMinVersion } from "../../types";
import { createTracer, expectInput, seeded } from "../shared";

const BASE = [31, 8, 54, 12, 77, 3, 46, 22];

function preset(
  id: string,
  label: string,
  description: string,
  version: MaxMinVersion,
  values: readonly number[]
): AlgorithmPreset {
  return { id, label, description, input: { kind: "maxmin", version, values } };
}

export const maxminModule: AlgorithmModule = {
  slug: "maxmin",
  name: "MaxMin",
  category: "searching",
  status: "pronto",
  disciplines: ["fpaa"],
  inputKind: "maxmin",
  summary: "Acha o maior e o menor do vetor de quatro jeitos e conta as comparações de cada um.",
  invariant: "max e min são o maior e o menor valor do trecho já examinado.",
  complexity: { best: "O(n)", average: "O(n)", worst: "O(n)", space: "O(log n) na versão 4" },
  pseudocode: [
    "max ← A[0]; min ← A[0]",
    "versão 1: se A[i] > max então max ← A[i]",
    "versão 1: se A[i] < min então min ← A[i]",
    "versão 2: se A[i] > max então max ← A[i]",
    "versão 2:   senão se A[i] < min então min ← A[i]",
    "versão 3: compare o par x, y e separe o maior e o menor",
    "versão 3: compare o maior do par com max e o menor com min",
    "versão 4: trecho com 1 ou 2 itens: resolva direto",
    "versão 4: divida o trecho ao meio e resolva cada metade",
    "versão 4: combine: compare os dois máximos e os dois mínimos",
    "retorne max e min",
  ],
  presets: [
    preset("v1", "Versão 1: duas comparações por item", "Sempre faz 2(n − 1) comparações.", 1, BASE),
    preset("v2", "Versão 2: usa senão", "Pula a segunda comparação quando acha um novo máximo.", 2, BASE),
    preset("v3", "Versão 3: itens em pares", "Faz cerca de 3n/2 comparações.", 3, BASE),
    preset("v4", "Versão 4: dividir e conquistar", "Divide ao meio e combina as respostas.", 4, BASE),
    preset("v2-pior", "Versão 2 no pior caso", "Vetor decrescente: nenhum item é novo máximo.", 2, [90, 72, 61, 50, 38, 27, 14, 5]),
  ],
  benchmarkSizes: [4, 8, 16, 32, 64],
  createBenchmarkInput(size) {
    const random = seeded(size * 31);
    return {
      kind: "maxmin",
      version: 4,
      values: Array.from({ length: size }, () => random(200) - 100),
    };
  },
  run(raw) {
    const input = expectInput(raw, "maxmin");
    const values = [...input.values];
    const n = values.length;
    const tracer = createTracer();
    let max: number | null = null;
    let min: number | null = null;

    const show = (
      line: number,
      narration: string,
      marks: Readonly<Record<number, BarState>> = {},
      range?: { left: number; right: number }
    ): void => {
      tracer.push(
        line,
        narration,
        { versão: input.version, max: max ?? "—", min: min ?? "—" },
        {
          kind: "bars",
          values,
          states: values.map((_, index) => marks[index] ?? "default"),
          range,
          legend: [
            { cor: "amarelo", texto: "comparando" },
            { cor: "verde", texto: "máximo atual" },
            { cor: "lilas", texto: "mínimo atual" },
            { cor: "azul", texto: "trecho atual" },
          ],
        }
      );
    };

    if (n === 0) {
      show(11, "O vetor está vazio, então não há máximo nem mínimo.");
      return { steps: tracer.steps, outcome: { kind: "maxmin-result", max: null, min: null } };
    }

    const greater = (a: number, b: number): boolean => {
      tracer.compare();
      return a > b;
    };
    const at = (index: number): number => values[index] ?? 0;
    let maxAt = 0;
    let minAt = 0;
    const marks = (...looking: number[]): Record<number, BarState> => ({
      [maxAt]: "sorted",
      [minAt]: "pivot",
      ...Object.fromEntries(looking.map((index) => [index, "comparing" as const])),
    });
    const setMax = (index: number): void => {
      max = at(index);
      maxAt = index;
      tracer.write();
    };
    const setMin = (index: number): void => {
      min = at(index);
      minAt = index;
      tracer.write();
    };

    if (input.version === 4) {
      const solve = (lo: number, hi: number): { hi: number; lo: number } => {
        const range = { left: lo, right: hi };
        if (hi - lo <= 1) {
          let top = lo;
          let bottom = lo;
          if (hi > lo) {
            if (greater(at(hi), at(lo))) top = hi;
            else bottom = hi;
          }
          tracer.write(2);
          show(8, `Trecho ${lo}..${hi}: máximo ${at(top)}, mínimo ${at(bottom)}.`, { [top]: "sorted", [bottom]: "pivot" }, range);
          return { hi: top, lo: bottom };
        }
        const mid = Math.floor((lo + hi) / 2);
        show(9, `Divide o trecho ${lo}..${hi} em ${lo}..${mid} e ${mid + 1}..${hi}.`, {}, range);
        const left = solve(lo, mid);
        const right = solve(mid + 1, hi);
        const top = greater(at(right.hi), at(left.hi)) ? right.hi : left.hi;
        const bottom = greater(at(left.lo), at(right.lo)) ? right.lo : left.lo;
        tracer.write(2);
        show(10, `Combina ${lo}..${hi}: máximo ${at(top)}, mínimo ${at(bottom)}, com 2 comparações.`, { [top]: "sorted", [bottom]: "pivot" }, range);
        return { hi: top, lo: bottom };
      };
      const result = solve(0, n - 1);
      maxAt = result.hi;
      minAt = result.lo;
      max = at(maxAt);
      min = at(minAt);
    } else if (input.version === 3) {
      let start = 1;
      if (n % 2 === 0) {
        const second = greater(at(1), at(0));
        setMax(second ? 1 : 0);
        setMin(second ? 0 : 1);
        start = 2;
        show(1, `Com n par, o primeiro par define max = ${max} e min = ${min} com uma comparação.`, marks(0, 1));
      } else {
        setMax(0);
        setMin(0);
        show(1, `Com n ímpar, A[0] = ${at(0)} começa como máximo e mínimo.`, marks());
      }
      for (let i = start; i + 1 < n; i += 2) {
        const second = greater(at(i + 1), at(i));
        const big = second ? i + 1 : i;
        const small = second ? i : i + 1;
        show(6, `No par ${at(i)} e ${at(i + 1)}, o maior é ${at(big)} e o menor é ${at(small)}.`, marks(i, i + 1));
        if (greater(at(big), at(maxAt))) setMax(big);
        if (greater(at(minAt), at(small))) setMin(small);
        show(7, `Só o maior disputa com max e só o menor disputa com min: max = ${max}, min = ${min}.`, marks(i, i + 1));
      }
    } else {
      setMax(0);
      setMin(0);
      show(1, `A[0] = ${at(0)} começa como máximo e mínimo.`, marks());
      for (let i = 1; i < n; i += 1) {
        if (input.version === 1) {
          if (greater(at(i), at(maxAt))) setMax(i);
          show(2, `Compara A[${i}] = ${at(i)} com o máximo: max = ${max}.`, marks(i));
          if (greater(at(minAt), at(i))) setMin(i);
          show(3, `Compara A[${i}] = ${at(i)} com o mínimo: min = ${min}.`, marks(i));
        } else if (greater(at(i), at(maxAt))) {
          setMax(i);
          show(4, `${at(i)} é o novo máximo, então não precisa olhar o mínimo.`, marks(i));
        } else {
          if (greater(at(minAt), at(i))) setMin(i);
          show(5, `${at(i)} não é máximo; compara com o mínimo: min = ${min}.`, marks(i));
        }
      }
    }

    show(11, `Fim da versão ${input.version}: máximo ${max}, mínimo ${min}, com ${tracer.comparisons} comparações entre elementos.`, { [maxAt]: "sorted", [minAt]: "pivot" });
    return { steps: tracer.steps, outcome: { kind: "maxmin-result", max, min } };
  },
};
