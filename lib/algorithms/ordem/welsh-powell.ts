import { coloringModule } from "./coloring";

export const welshPowellModule = coloringModule(true, {
  slug: "welsh-powell",
  name: "Welsh-Powell",
  summary: "Colore primeiro os vértices com mais vizinhos, uma cor de cada vez.",
  invariant: "Cada cor é dada a um conjunto de vértices sem arestas entre si.",
  complexity: { best: "O(V²)", average: "O(V²)", worst: "O(V³)", space: "O(V)" },
  pseudocode: [
    "ordenar os vértices pelo grau, do maior para o menor",
    "enquanto houver vértice sem cor, abrir uma cor nova",
    "  pular o vértice que tem vizinho com essa cor",
    "  pintar com ela os demais, na ordem",
    "retornar as cores",
  ],
});
