import { presetGraph } from "../shared";

const HEXAGON = {
  A: [12, 48], B: [34, 16], C: [34, 80], D: [64, 16], E: [64, 80], F: [88, 48],
} as const;

export const TREE_PRESETS = [
  {
    id: "bairros",
    label: "Cabos entre seis prédios",
    description: "Ligar todos os pontos gastando o mínimo de cabo.",
    input: presetGraph(HEXAGON, "A-B:4 A-C:2 B-C:1 B-D:5 C-E:8 D-E:2 D-F:6 E-F:3", { weighted: true }),
  },
  {
    id: "empates",
    label: "Pesos repetidos",
    description: "Há mais de uma árvore com o mesmo custo mínimo.",
    input: presetGraph(HEXAGON, "A-B:2 A-C:2 B-C:2 B-D:3 C-E:3 D-E:1 D-F:4 E-F:4", { weighted: true }),
  },
  {
    id: "duas-ilhas",
    label: "Duas ilhas sem ligação",
    description: "Sem caminho entre as partes, o resultado é uma floresta.",
    input: presetGraph(HEXAGON, "A-B:4 A-C:2 B-C:1 D-E:2 D-F:6 E-F:3", { weighted: true }),
  },
] as const;
