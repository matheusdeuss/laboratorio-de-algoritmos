import type { AlgorithmModule } from "../../types";
import { coloracaoGulosaModule } from "./coloracao-gulosa";
import { ordenacaoTopologicaModule } from "./ordenacao-topologica";
import { welshPowellModule } from "./welsh-powell";

export const orderAlgorithms: readonly AlgorithmModule[] = [
  ordenacaoTopologicaModule,
  coloracaoGulosaModule,
  welshPowellModule,
];
