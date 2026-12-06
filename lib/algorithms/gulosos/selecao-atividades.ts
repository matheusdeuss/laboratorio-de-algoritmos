import type { Activity, AlgorithmModule, AlgorithmPreset, DpCellState } from "../../types";
import { createTracer, expectInput, seeded, stableSort } from "../shared";

function preset(id: string, label: string, description: string, text: string): AlgorithmPreset {
  const activities = text.split(" ").map((token) => {
    const [name = "", start = "0", end = "1"] = token.split(/[:-]/);
    return { name, start: Number(start), end: Number(end) };
  });
  return { id, label, description, input: { kind: "activities", activities } };
}

export const selecaoAtividadesModule: AlgorithmModule = {
  slug: "selecao-atividades",
  name: "Seleção de Atividades",
  category: "gulosos",
  status: "pronto",
  disciplines: ["fpaa"],
  inputKind: "activities",
  summary: "Escolhe o maior número de atividades que não se sobrepõem, olhando quem termina primeiro.",
  invariant: "As atividades escolhidas não se sobrepõem e a última escolhida termina o mais cedo possível.",
  complexity: { best: "O(n log n)", average: "O(n log n)", worst: "O(n log n)", space: "O(n)" },
  pseudocode: [
    "ordenar as atividades pelo horário de término",
    "escolhidas ← ∅; livre ← 0",
    "para cada atividade a, nessa ordem, faça",
    "  se a.início ≥ livre então",
    "    escolher a; livre ← a.término",
    "  senão descartar a, porque há conflito",
    "retornar escolhidas",
  ],
  presets: [
    preset("salas", "Uma sala, várias aulas", "Oito pedidos para o mesmo espaço.", "A:1-4 B:3-5 C:0-6 D:5-7 E:3-9 F:6-10 G:8-11 H:12-14"),
    preset("longa", "A armadilha da atividade longa", "Começar primeiro não é um bom critério.", "A:0-12 B:1-3 C:4-6 D:7-9 E:10-12"),
    preset("curta", "A armadilha da atividade curta", "A mais curta atrapalha duas outras.", "A:0-5 B:4-7 C:6-11"),
  ],
  benchmarkSizes: [4, 8, 12, 16, 20],
  createBenchmarkInput(size) {
    const random = seeded(size * 13);
    const activities: Activity[] = Array.from({ length: size }, (_, index) => {
      const start = random(20);
      return { name: `T${index + 1}`, start, end: start + 1 + random(4) };
    });
    return { kind: "activities", activities };
  },
  run(raw) {
    const input = expectInput(raw, "activities");
    const tracer = createTracer();
    const sorted = stableSort(input.activities, (a, b) => {
      tracer.compare();
      return a.end - b.end || a.start - b.start;
    });
    const horizon = Math.max(1, ...sorted.map((item) => item.end));
    const status: DpCellState[] = sorted.map(() => "computed");
    const selected: string[] = [];
    let free = 0;

    const show = (line: number, narration: string): void => {
      tracer.push(
        line,
        narration,
        { livre: free, escolhidas: selected.length },
        {
          kind: "dp-table",
          title: "Linha do tempo",
          rowHeaders: sorted.map((item) => `${item.name} ${item.start}–${item.end}`),
          colHeaders: Array.from({ length: horizon }, (_, hour) => String(hour)),
          cells: sorted.map((item, index) =>
            Array.from({ length: horizon }, (_, hour) => {
              const busy = hour >= item.start && hour < item.end;
              return { value: "", state: busy ? (status[index] ?? "computed") : ("empty" as const) };
            })
          ),
          summaryBadge: `escolhidas: ${selected.join(", ") || "nenhuma"}`,
          legend: [
            { cor: "amarelo", texto: "analisando" },
            { cor: "verde", texto: "escolhida" },
            { cor: "lilas", texto: "descartada" },
          ],
        }
      );
    };

    show(1, "As atividades estão em ordem de término: quem libera o espaço mais cedo vem primeiro.");
    sorted.forEach((item, index) => {
      status[index] = "computing";
      show(3, `Analisa ${item.name}, das ${item.start} às ${item.end}. O espaço fica livre a partir de ${free}.`);
      tracer.compare();
      if (item.start >= free) {
        status[index] = "optimal";
        selected.push(item.name);
        free = item.end;
        tracer.write(2);
        show(5, `${item.name} começa depois que o espaço fica livre: entra. Livre agora a partir de ${free}.`);
      } else {
        status[index] = "covered";
        show(6, `${item.name} começa às ${item.start}, antes de ${free}: há conflito, fica de fora.`);
      }
    });
    show(7, `Resultado: ${selected.length} atividade(s) sem sobreposição: ${selected.join(", ") || "nenhuma"}.`);
    return { steps: tracer.steps, outcome: { kind: "selection-result", selected } };
  },
};
