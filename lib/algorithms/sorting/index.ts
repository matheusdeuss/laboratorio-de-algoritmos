import type { AlgorithmModule } from "../../types";
import { bubbleSortModule } from "./bubble-sort";
import { mergeSortModule } from "./merge-sort";
import { quickSortModule } from "./quick-sort";

export { bubbleSortModule, mergeSortModule, quickSortModule };

export const sortingAlgorithms: readonly AlgorithmModule[] = [
  bubbleSortModule,
  mergeSortModule,
  quickSortModule,
];
