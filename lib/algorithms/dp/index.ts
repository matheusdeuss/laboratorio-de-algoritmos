import type { AlgorithmModule } from "../../types";
import { fibonacciDpModule } from "./fibonacci-dp";
import { knapsack01Module } from "./knapsack-01";
import { lcsModule } from "./lcs";

export const dpAlgorithms: readonly AlgorithmModule[] = [
  fibonacciDpModule,
  knapsack01Module,
  lcsModule,
];
