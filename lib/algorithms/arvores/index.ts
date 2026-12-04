import type { AlgorithmModule } from "../../types";
import { bellmanFordModule } from "./bellman-ford";
import { floydWarshallModule } from "./floyd-warshall";
import { kruskalModule } from "./kruskal";
import { primModule } from "./prim";

export const treeAlgorithms: readonly AlgorithmModule[] = [
  primModule,
  kruskalModule,
  bellmanFordModule,
  floydWarshallModule,
];
