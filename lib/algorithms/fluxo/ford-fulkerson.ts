import { maxFlowModule } from "./max-flow";

export const fordFulkersonModule = maxFlowModule(false, {
  slug: "ford-fulkerson",
  name: "Ford-Fulkerson",
  summary: "Aumenta o fluxo enquanto houver um caminho com folga, procurado em profundidade.",
  complexity: { best: "O(E)", average: "O(E · f)", worst: "O(E · f)", space: "O(V + E)" },
  pseudocode: [
    "fluxo ← 0 em todas as ligações",
    "enquanto houver caminho com folga, achado em profundidade, faça",
    "  folga ← menor capacidade livre do caminho",
    "  somar a folga no sentido do caminho e descontar no contrário",
    "retornar o fluxo total",
  ],
});
