import type { AlgorithmModule, DpCellState } from "../../types";
import { benchmarkGraph, createTracer, expectInput, graphVisual, presetGraph } from "../shared";

const SQUARE = { A: [16, 20], B: [80, 20], C: [80, 76], D: [16, 76] } as const;

export const floydWarshallModule: AlgorithmModule = {
  slug: "floyd-warshall",
  name: "Floyd-Warshall",
  category: "arvores",
  status: "pronto",
  disciplines: ["grafos"],
  inputKind: "graph",
  graphEditor: { start: false, target: false, allowNegative: true },
  summary: "Calcula em uma tabela a menor distância entre todos os pares de vértices.",
  invariant: "Depois da rodada k, cada célula é o menor caminho que só passa pelos k primeiros vértices.",
  complexity: { best: "O(V³)", average: "O(V³)", worst: "O(V³)", space: "O(V²)" },
  pseudocode: [
    "d[i][j] ← peso da aresta, 0 na diagonal, ∞ no resto",
    "para cada vértice k, como ponto de passagem, faça",
    "  para cada par (i, j) faça",
    "    se d[i][k] + d[k][j] < d[i][j] então",
    "      d[i][j] ← d[i][k] + d[k][j]",
    "se algum d[i][i] < 0, há ciclo negativo",
    "retornar a tabela d",
  ],
  presets: [
    { id: "quatro", label: "Quatro vértices dirigidos", description: "Caminhos indiretos vencem arestas diretas.", input: presetGraph(SQUARE, "A>B:3 A>D:7 B>A:8 B>C:2 C>A:5 C>D:1 D>A:2", { directed: true, weighted: true }) },
    { id: "negativo", label: "Com peso negativo", description: "Uma aresta negativa, sem ciclo negativo.", input: presetGraph(SQUARE, "A>B:4 A>C:9 B>C:-2 C>D:3 D>A:6", { directed: true, weighted: true }) },
    { id: "ciclo", label: "Com ciclo negativo", description: "A diagonal fica negativa.", input: presetGraph(SQUARE, "A>B:2 B>C:-5 C>A:1 C>D:3", { directed: true, weighted: true }) },
  ],
  benchmarkSizes: [4, 6, 8, 10, 12, 14],
  createBenchmarkInput: (size) => benchmarkGraph(size, { directed: true }),
  run(raw) {
    const input = expectInput(raw, "graph");
    const tracer = createTracer();
    const ids = input.nodes.map((node) => node.id);
    const n = ids.length;
    const d: number[][] = ids.map((_, i) => ids.map((__, j) => (i === j ? 0 : Infinity)));
    const put = (from: string, to: string, weight: number): void => {
      const row = d[ids.indexOf(from)];
      const j = ids.indexOf(to);
      if (row && j >= 0 && weight < (row[j] ?? Infinity)) row[j] = weight;
    };
    for (const edge of input.edges) {
      put(edge.from, edge.to, edge.weight);
      if (!input.directed) put(edge.to, edge.from, edge.weight);
    }
    const get = (i: number, j: number): number => d[i]?.[j] ?? Infinity;

    const show = (line: number, narration: string, k: number, cell?: readonly [number, number], final = false): void => {
      if (n === 0) {
        tracer.push(line, narration, {}, graphVisual(input));
        return;
      }
      tracer.push(
        line,
        narration,
        { k: ids[k] ?? "—" },
        {
          kind: "dp-table",
          title: "Menores distâncias",
          rowHeaders: ids,
          colHeaders: ids,
          cells: d.map((row, i) =>
            row.map((value, j) => {
              let state: DpCellState = Number.isFinite(value) ? "computed" : "empty";
              if (cell && ((i === cell[0] && j === k) || (i === k && j === cell[1]))) state = "dependency";
              if (cell && i === cell[0] && j === cell[1]) state = "computing";
              if (final && Number.isFinite(value)) state = i === j && value < 0 ? "covered" : "optimal";
              return { value: Number.isFinite(value) ? value : "∞", state };
            })
          ),
          summaryBadge: final ? "de linha para coluna" : `passando por ${ids[k] ?? "nenhum vértice"}`,
        }
      );
    };

    tracer.write(n * n);
    show(1, "A tabela começa só com as arestas diretas.", -1);
    let negativeCycle = false;
    for (let k = 0; k < n && !negativeCycle; k += 1) {
      show(2, `Rodada ${ids[k]}: algum caminho fica mais barato passando por ${ids[k]}?`, k);
      for (let i = 0; i < n; i += 1) {
        for (let j = 0; j < n; j += 1) {
          tracer.compare();
          const through = get(i, k) + get(k, j);
          if (through < get(i, j)) {
            const row = d[i];
            if (row) row[j] = through;
            tracer.write();
            show(5, `${ids[i]} até ${ids[j]} por ${ids[k]} custa ${through}: melhor que antes.`, k, [i, j]);
          }
        }
      }
      negativeCycle = ids.some((_, i) => get(i, i) < 0);
    }
    show(
      negativeCycle ? 6 : 7,
      negativeCycle ? "Um valor negativo na diagonal mostra um ciclo negativo: as distâncias não têm mínimo." : "Tabela pronta: cada célula é a menor distância da linha até a coluna.",
      n - 1,
      undefined,
      true
    );
    return {
      steps: tracer.steps,
      outcome: {
        kind: "all-pairs-result",
        ids,
        matrix: d.map((row) => row.map((value) => (Number.isFinite(value) ? value : null))),
        negativeCycle,
      },
    };
  },
};
