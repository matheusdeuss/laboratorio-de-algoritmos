import type { AlgorithmModule } from "../../types";
import { edmondsKarpModule } from "./edmonds-karp";
import { emparelhamentoBipartidoModule } from "./emparelhamento-bipartido";
import { fordFulkersonModule } from "./ford-fulkerson";

export const flowAlgorithms: readonly AlgorithmModule[] = [
  fordFulkersonModule,
  edmondsKarpModule,
  emparelhamentoBipartidoModule,
];
