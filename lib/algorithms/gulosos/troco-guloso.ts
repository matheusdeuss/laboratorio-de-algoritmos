import type { AlgorithmModule, AlgorithmPreset, DpCell, DpCellState } from "../../types";
import { createTracer, expectInput } from "../shared";

export function greedyChange(coins: readonly number[], amount: number): { used: number[]; rest: number } {
  const used: number[] = [];
  let rest = amount;
  for (const coin of [...coins].sort((a, b) => b - a)) {
    while (coin > 0 && coin <= rest) {
      used.push(coin);
      rest -= coin;
    }
  }
  return { used, rest };
}

export function coinPreset(
  id: string,
  label: string,
  description: string,
  coins: readonly number[],
  amount: number
): AlgorithmPreset {
  return { id, label, description, input: { kind: "coins", coins, amount } };
}

export const trocoGulosoModule: AlgorithmModule = {
  slug: "troco-guloso",
  name: "Troco guloso",
  category: "gulosos",
  status: "pronto",
  disciplines: ["fpaa"],
  inputKind: "coins",
  summary: "Usa sempre a maior moeda que cabe. Com alguns conjuntos de moedas, isso falha.",
  invariant: "A soma das moedas usadas mais o resto é sempre igual ao valor pedido.",
  complexity: { best: "O(m log m)", average: "O(m log m + V)", worst: "O(m log m + V)", space: "O(V)" },
  pseudocode: [
    "ordenar as moedas da maior para a menor",
    "resto ← V",
    "para cada moeda m faça",
    "  enquanto m ≤ resto faça",
    "    usar m; resto ← resto − m",
    "se resto = 0 então retornar as moedas usadas",
    "senão avisar que o guloso não fechou o troco",
  ],
  presets: [
    coinPreset("moedas-134", "Moedas 1, 3 e 4 para 6", "O guloso usa 3 moedas, mas 2 bastam.", [1, 3, 4], 6),
    coinPreset("real", "Moedas 1, 5, 10 e 25 para 38", "Com este conjunto o guloso acerta.", [1, 5, 10, 25], 38),
    coinPreset("sem-fecho", "Moedas 3 e 4 para 6", "O guloso trava, embora 3 + 3 feche o troco.", [3, 4], 6),
  ],
  benchmarkSizes: [5, 10, 20, 30, 40],
  createBenchmarkInput(size) {
    return { kind: "coins", coins: [1, 3, 4], amount: size };
  },
  run(raw) {
    const input = expectInput(raw, "coins");
    const coins = [...input.coins].filter((coin) => coin > 0).sort((a, b) => b - a);
    const tracer = createTracer();
    const count = coins.map(() => 0);
    const used: number[] = [];
    let rest = input.amount;

    const show = (line: number, narration: string, current: number, final = false): void => {
      tracer.push(
        line,
        narration,
        { valor: input.amount, resto: rest, moedas: used.length },
        {
          kind: "dp-table",
          title: "Moedas usadas",
          rowHeaders: coins.map((coin) => `moeda ${coin}`),
          colHeaders: ["usadas", "soma"],
          cells: coins.map((coin, index) => {
            const state: DpCellState =
              index === current ? "computing" : final && (count[index] ?? 0) > 0 ? "optimal" : (count[index] ?? 0) > 0 ? "computed" : "empty";
            const cells: DpCell[] = [
              { value: count[index] ?? 0, state },
              { value: (count[index] ?? 0) * coin, state },
            ];
            return cells;
          }),
          summaryBadge: `falta ${rest} de ${input.amount}`,
          legend: [
            { cor: "amarelo", texto: "moeda em análise" },
            { cor: "verde", texto: "no troco final" },
          ],
        }
      );
    };

    tracer.write();
    show(2, `Falta dar ${input.amount}. As moedas estão da maior para a menor.`, -1);
    coins.forEach((coin, index) => {
      for (;;) {
        tracer.compare();
        if (coin > rest) {
          show(4, `A moeda ${coin} não cabe no resto ${rest}; passa para a próxima.`, index);
          return;
        }
        rest -= coin;
        count[index] = (count[index] ?? 0) + 1;
        used.push(coin);
        tracer.write();
        show(5, `A moeda ${coin} cabe: usa uma e o resto vira ${rest}.`, index);
      }
    });
    const possible = rest === 0;
    show(
      possible ? 6 : 7,
      possible
        ? `Troco fechado com ${used.length} moedas. O guloso não prova que esse é o menor número.`
        : `O guloso parou com resto ${rest}: ele não volta atrás para trocar uma escolha.`,
      -1,
      true
    );
    return { steps: tracer.steps, outcome: { kind: "coins-result", possible, amount: input.amount, used } };
  },
};
