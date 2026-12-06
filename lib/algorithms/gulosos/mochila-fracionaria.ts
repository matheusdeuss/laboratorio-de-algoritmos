import type { AlgorithmModule, DpCellState, KnapsackItem } from "../../types";
import { createTracer, expectInput, seeded, stableSort } from "../shared";

const decimal = (value: number): string =>
  (Math.round(value * 100) / 100).toLocaleString("pt-BR");

const items = (text: string): KnapsackItem[] =>
  text.split(" ").map((token) => {
    const [name = "", weight = "1", value = "0"] = token.split(":");
    return { name, weight: Number(weight), value: Number(value) };
  });

export const mochilaFracionariaModule: AlgorithmModule = {
  slug: "mochila-fracionaria",
  name: "Mochila Fracionária",
  category: "gulosos",
  status: "pronto",
  disciplines: ["fpaa"],
  inputKind: "dp-knapsack",
  summary: "Pega primeiro o item com maior valor por quilo e corta o último que não cabe inteiro.",
  invariant: "Cada quilo dentro da mochila vale pelo menos tanto quanto qualquer quilo que ficou de fora.",
  complexity: { best: "O(n log n)", average: "O(n log n)", worst: "O(n log n)", space: "O(n)" },
  pseudocode: [
    "calcular valor / peso de cada item",
    "ordenar os itens por valor / peso, do maior para o menor",
    "livre ← capacidade",
    "para cada item, nessa ordem, faça",
    "  se peso ≤ livre então levar o item inteiro",
    "  senão levar a fração livre / peso e encher a mochila",
    "retornar o valor total",
  ],
  presets: [
    { id: "classico", label: "Três itens, capacidade 10", description: "O último item entra só em parte.", input: { kind: "dp-knapsack", capacity: 10, items: items("Ouro:2:20 Prata:5:30 Cobre:6:24") } },
    { id: "guloso-01", label: "O caso que engana a 0/1", description: "Compare com a Mochila 0/1 nos mesmos itens.", input: { kind: "dp-knapsack", capacity: 10, items: items("Estátua:6:36 Vaso:5:25 Quadro:5:25") } },
    { id: "folga", label: "Tudo cabe", description: "A mochila sobra.", input: { kind: "dp-knapsack", capacity: 20, items: items("Livro:3:9 Mapa:1:7 Lanterna:4:8") } },
  ],
  benchmarkSizes: [4, 8, 12, 16, 20],
  createBenchmarkInput(size) {
    const random = seeded(size * 17);
    return {
      kind: "dp-knapsack",
      capacity: size * 3,
      items: Array.from({ length: size }, (_, index) => ({ name: `I${index + 1}`, weight: 1 + random(8), value: 1 + random(40) })),
    };
  },
  run(raw) {
    const input = expectInput(raw, "dp-knapsack");
    const tracer = createTracer();
    const sorted = stableSort(input.items, (a, b) => {
      tracer.compare();
      return b.value * a.weight - a.value * b.weight;
    });
    const fraction = sorted.map(() => 0);
    const status: DpCellState[] = sorted.map(() => "empty");
    let free = input.capacity;
    let total = 0;

    const show = (line: number, narration: string): void => {
      tracer.push(
        line,
        narration,
        { livre: free, valor: decimal(total) },
        {
          kind: "dp-table",
          title: "Itens em ordem de valor por quilo",
          rowHeaders: sorted.map((item) => item.name),
          colHeaders: ["peso", "valor", "valor/kg", "fração", "ganho"],
          cells: sorted.map((item, index) => {
            const state = status[index] ?? "empty";
            const part = fraction[index] ?? 0;
            return [item.weight, item.value, decimal(item.value / item.weight), `${decimal(part * 100)}%`, decimal(part * item.value)].map(
              (value) => ({ value, state })
            );
          }),
          summaryBadge: `livre ${free} kg · valor ${decimal(total)}`,
          legend: [
            { cor: "amarelo", texto: "analisando" },
            { cor: "verde", texto: "na mochila" },
            { cor: "lilas", texto: "ficou de fora" },
          ],
        }
      );
    };

    show(2, "Os itens estão em ordem de valor por quilo: o quilo mais valioso vem primeiro.");
    sorted.forEach((item, index) => {
      status[index] = "computing";
      tracer.compare();
      if (free === 0) {
        status[index] = "covered";
        show(4, `A mochila já está cheia: ${item.name} fica de fora.`);
        return;
      }
      const part = item.weight <= free ? 1 : free / item.weight;
      const weight = Math.min(item.weight, free);
      fraction[index] = part;
      free -= weight;
      total += part * item.value;
      status[index] = "optimal";
      tracer.write(2);
      show(
        part === 1 ? 5 : 6,
        part === 1
          ? `${item.name} cabe inteiro: ocupa ${item.weight} kg e soma ${item.value}.`
          : `${item.name} não cabe inteiro: leva ${weight} de ${item.weight} kg e soma ${decimal(part * item.value)}.`
      );
    });
    show(7, `Valor total: ${decimal(total)}, com ${input.capacity - free} kg usados.`);
    return {
      steps: tracer.steps,
      outcome: {
        kind: "fraction-result",
        totalValue: total,
        totalWeight: input.capacity - free,
        taken: sorted.map((item, index) => ({ name: item.name, fraction: fraction[index] ?? 0 })).filter((item) => item.fraction > 0),
      },
    };
  },
};
