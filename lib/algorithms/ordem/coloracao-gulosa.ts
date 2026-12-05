import { coloringModule } from "./coloring";

export const coloracaoGulosaModule = coloringModule(false, {
  slug: "coloracao-gulosa",
  name: "Coloração gulosa",
  summary: "Dá a cada vértice a primeira cor que nenhum vizinho usa.",
  invariant: "Dois vértices vizinhos já coloridos nunca têm a mesma cor.",
  complexity: { best: "O(V + E)", average: "O(V + E)", worst: "O(V · E)", space: "O(V)" },
  pseudocode: [
    "fixar uma ordem dos vértices",
    "para cada vértice v, na ordem, faça cor ← 1",
    "  enquanto algum vizinho de v usa cor: cor ← cor + 1",
    "  pintar v com cor",
    "retornar as cores",
  ],
});
