import type { AlgorithmModule } from "../../types";
import { maxminModule } from "./maxmin";
import { trocoMinimoModule } from "./troco-minimo";

export const fpaaExtraAlgorithms: readonly AlgorithmModule[] = [maxminModule, trocoMinimoModule];
