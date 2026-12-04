import type { AlgorithmModule } from "../../types";
import { mochilaFracionariaModule } from "./mochila-fracionaria";
import { selecaoAtividadesModule } from "./selecao-atividades";
import { trocoGulosoModule } from "./troco-guloso";

export const greedyAlgorithms: readonly AlgorithmModule[] = [
  selecaoAtividadesModule,
  mochilaFracionariaModule,
  trocoGulosoModule,
];
