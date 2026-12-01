import type { AlgorithmModule } from "../../types";
import { linearSearchModule } from "./linear-search";
import { binarySearchModule } from "./binary-search";
import { jumpSearchModule } from "./jump-search";

export { linearSearchModule, binarySearchModule, jumpSearchModule };

export const searchingAlgorithms: readonly AlgorithmModule[] = [
  linearSearchModule,
  binarySearchModule,
  jumpSearchModule,
];
