import type { AlgorithmModule } from "../../types";
import { bfsModule } from "./bfs";
import { dfsModule } from "./dfs";
import { dijkstraModule } from "./dijkstra";

export { bfsModule, dfsModule, dijkstraModule };

export const graphAlgorithms: readonly AlgorithmModule[] = [
  bfsModule,
  dfsModule,
  dijkstraModule,
];
