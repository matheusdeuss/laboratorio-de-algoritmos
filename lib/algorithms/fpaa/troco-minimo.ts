import type { AlgorithmModule, DpCell, DpCellState } from "../../types";
import { coinPreset, greedyChange } from "../gulosos/troco-guloso";
import { createTracer, expectInput } from "../shared";

export const trocoMinimoModule: AlgorithmModule = {
  slug: "troco-minimo",
  name: "Troco mínimo",
  category: "dp",
  status: "pronto",
  disciplines: ["fpaa"],
  inputKind: "coins",
  summary: "Preenche uma tabela de 0 até V com o menor número de moedas para cada valor.",
  invariant: "Antes de calcular t[v], todas as posições menores que v já têm o menor número de moedas.",
  complexity: { best: "O(m · V)", average: "O(m · V)", worst: "O(m · V)", space: "O(V)" },
  pseudocode: [
    "t[0] ← 0",
    "para v de 1 até V faça",
    "  t[v] ← ∞",
    "  para cada moeda m ≤ v faça",
    "    se t[v − m] + 1 < t[v] então",
    "      t[v] ← t[v − m] + 1; última[v] ← m",
    "voltar por última[] a partir de V para listar as moedas",
    "retornar as moedas, ou avisar que não há troco",
  ],
  presets: [
    coinPreset("moedas-134", "Moedas 1, 3 e 4 para 6", "A tabela acha 3 + 3, melhor que o guloso.", [1, 3, 4], 6),
    coinPreset("real", "Moedas 1, 5, 10 e 25 para 38", "Aqui tabela e guloso empatam.", [1, 5, 10, 25], 38),
    coinPreset("sem-fecho", "Moedas 3 e 4 para 6", "O guloso trava; a tabela fecha o troco.", [3, 4], 6),
    coinPreset("impossivel", "Moedas 4 e 6 para 9", "Nenhuma combinação dá um valor ímpar.", [4, 6], 9),
  ],
  benchmarkSizes: [5, 10, 20, 30, 40],
  createBenchmarkInput(size) {
    return { kind: "coins", coins: [1, 3, 4], amount: size };
  },
  run(raw) {
    const input = expectInput(raw, "coins");
    const coins = [...input.coins].filter((coin) => coin > 0).sort((a, b) => a - b);
    const total = input.amount;
    const tracer = createTracer();
    const best: number[] = Array.from({ length: total + 1 }, () => Infinity);
    const last: number[] = Array.from({ length: total + 1 }, () => 0);

    const show = (
      line: number,
      narration: string,
      current: number,
      dependency: number,
      path: ReadonlySet<number> = new Set(),
      badge = ""
    ): void => {
      const state = (v: number, filled: boolean): DpCellState =>
        path.has(v) ? "optimal" : v === current ? "computing" : v === dependency ? "dependency" : filled ? "computed" : "empty";
      const row = (values: readonly number[], show: (n: number, v: number) => string): DpCell[] =>
        values.map((n, v) => {
          const filled = Number.isFinite(best[v]) || v < current;
          return { value: filled || v === current ? show(n, v) : "", state: state(v, filled) };
        });
      tracer.push(
        line,
        narration,
        { v: current < 0 ? total : current, V: total },
        {
          kind: "dp-table",
          title: "Menor número de moedas por valor",
          rowHeaders: ["moedas", "última"],
          colHeaders: Array.from({ length: total + 1 }, (_, v) => String(v)),
          cells: [
            row(best, (n) => (Number.isFinite(n) ? String(n) : "∞")),
            row(last, (n) => (n > 0 ? String(n) : "—")),
          ],
          summaryBadge: badge || `moedas ${coins.join(", ")}`,
        }
      );
    };

    best[0] = 0;
    tracer.write();
    show(1, "Para o valor 0 não é preciso nenhuma moeda.", 0, -1);
    for (let v = 1; v <= total; v += 1) {
      for (const coin of coins) {
        if (coin > v) break;
        tracer.compare();
        const candidate = (best[v - coin] ?? Infinity) + 1;
        if (candidate < (best[v] ?? Infinity)) {
          best[v] = candidate;
          last[v] = coin;
          tracer.write();
          show(6, `Valor ${v}: usar a moeda ${coin} sobre o valor ${v - coin} dá ${candidate} moeda(s), o melhor até agora.`, v, v - coin);
        } else {
          show(5, `Valor ${v}: a moeda ${coin} não melhora o que já existe.`, v, v - coin);
        }
      }
      if (!Number.isFinite(best[v])) {
        show(3, `Nenhuma moeda fecha o valor ${v}; a posição fica com ∞.`, v, -1);
      }
    }

    const used: number[] = [];
    const path = new Set<number>();
    const possible = Number.isFinite(best[total]);
    if (possible) {
      let v = total;
      path.add(v);
      while (v > 0) {
        const coin = last[v] ?? v;
        used.push(coin);
        v -= coin;
        path.add(v);
      }
      used.sort((a, b) => b - a);
    }
    const greedy = greedyChange(coins, total);
    const greedyText = greedy.rest === 0 ? `${greedy.used.length} moeda(s)` : "não fecha o troco";
    show(
      possible ? 7 : 8,
      possible
        ? `Troco mínimo: ${used.join(" + ") || "nenhuma moeda"}. O guloso, na mesma entrada: ${greedyText}.`
        : "Não existe combinação de moedas para esse valor.",
      -1,
      -1,
      path,
      `tabela: ${possible ? `${used.length} moeda(s)` : "sem troco"} · guloso: ${greedyText}`
    );
    return { steps: tracer.steps, outcome: { kind: "coins-result", possible, amount: total, used } };
  },
};
