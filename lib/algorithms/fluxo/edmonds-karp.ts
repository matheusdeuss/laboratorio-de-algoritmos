import { maxFlowModule } from "./max-flow";

export const edmondsKarpModule = maxFlowModule(true, {
  slug: "edmonds-karp",
  name: "Edmonds-Karp",
  summary: "Usa busca em largura para escolher sempre o caminho aumentante com menos ligações.",
  complexity: { best: "O(E)", average: "O(V · E²)", worst: "O(V · E²)", space: "O(V + E)" },
  pseudocode: [
    "fluxo ← 0 em todas as ligações",
    "enquanto houver caminho com folga, achado em largura, faça",
    "  folga ← menor capacidade livre do caminho",
    "  somar a folga no sentido do caminho e descontar no contrário",
    "retornar o fluxo total",
  ],
});
