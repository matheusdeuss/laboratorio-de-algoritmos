import type { AlgorithmInput, AlgorithmModule, VariableScalar } from "./types";
import { CATEGORY_LABELS } from "./types";

export type TutorMode = "explain" | "counterfactual" | "quiz" | "generate-input";

export interface TutorStepContext {
  readonly stepIndex: number;
  readonly totalSteps: number;
  readonly activeLine: number;
  readonly narration: string;
  readonly comparisons: number;
  readonly writes: number;
  readonly totalOperations: number;
  readonly variables: Readonly<Record<string, VariableScalar>>;
}

export interface TutorRequestPayload {
  readonly slug: string;
  readonly mode: TutorMode;
  readonly question: string;
  readonly stepContext: TutorStepContext;
}

export interface TutorQuiz {
  readonly prompt: string;
  readonly options: readonly string[];
  readonly answerIndex: number;
  readonly explanation: string;
}

export interface TutorResponsePayload {
  readonly answer: string;
  readonly highlights: readonly string[];
  readonly engine: "local-pedagogical" | "cloud-llm";
  readonly quiz?: TutorQuiz;
  readonly generatedInput?: {
    readonly label: string;
    readonly input: AlgorithmInput;
  };
}

function formatVars(vars: Readonly<Record<string, VariableScalar>>): string {
  const entries = Object.entries(vars).slice(0, 6);
  if (entries.length === 0) return "nenhuma variável auxiliar ativa";
  return entries
    .map(([k, v]) => `${k} = ${v === null ? "∞" : String(v)}`)
    .join(", ");
}

function synthesizeInputFromPrompt(
  mod: AlgorithmModule,
  prompt: string
): { readonly label: string; readonly input: AlgorithmInput } {
  const q = prompt.toLowerCase();

  switch (mod.inputKind) {
    case "sorting": {
      if (q.includes("invert") || q.includes("pior") || q.includes("decres")) {
        const values = q.includes("negativ")
          ? [24, 15, 8, 0, -4, -11, -19, -27]
          : [64, 52, 41, 33, 25, 18, 9, 3];
        return {
          label: "Caso adversário decrescente gerado pelo Tutor",
          input: { kind: "sorting", values },
        };
      }
      if (q.includes("repet") || q.includes("duplic") || q.includes("iguai")) {
        return {
          label: "Vetor com muitas duplicatas e negativos",
          input: { kind: "sorting", values: [7, -3, 7, 0, -3, 12, 7, 0, -3] },
        };
      }
      if (q.includes("ordenad") || q.includes("melhor") || q.includes("quase")) {
        return {
          label: "Vetor quase ordenado (teste de saída antecipada)",
          input: { kind: "sorting", values: [-8, -2, 4, 9, 12, 11, 18, 25] },
        };
      }
      if (q.includes("negativ")) {
        return {
          label: "Mistura de negativos, zero e positivos",
          input: { kind: "sorting", values: [-18, 25, -4, 0, 13, -29, 8, -1] },
        };
      }
      return {
        label: "Amostra caótica balanceada",
        input: { kind: "sorting", values: [19, -7, 42, 0, 19, -15, 8, 31, 4] },
      };
    }

    case "searching": {
      if (
        q.includes("sem ") ||
        q.includes("ausente") ||
        q.includes("inexist") ||
        q.includes("não") ||
        q.includes("nao") ||
        q.includes("pior")
      ) {
        return {
          label: "Busca sem resultado (alvo ausente no vetor)",
          input: {
            kind: "searching",
            values: [-14, -5, 2, 8, 15, 23, 37, 49, 64],
            target: 30,
          },
        };
      }
      if (q.includes("negativ")) {
        return {
          label: "Busca de valor negativo em vetor misto",
          input: {
            kind: "searching",
            values: [-32, -19, -11, -4, 0, 7, 18, 29],
            target: -19,
          },
        };
      }
      return {
        label: "Busca no extremo final do vetor",
        input: {
          kind: "searching",
          values: [3, 9, 14, 21, 28, 36, 45, 58, 72],
          target: 72,
        },
      };
    }

    case "graph": {
      if (
        q.includes("sem caminho") ||
        q.includes("desconex") ||
        q.includes("isolad") ||
        q.includes("imposs")
      ) {
        return {
          label: "Grafo desconexo (destino F inalcançável a partir de A)",
          input: {
            kind: "graph",
            directed: false,
            weighted: mod.slug === "dijkstra",
            startNode: "A",
            targetNode: "F",
            nodes: [
              { id: "A", label: "A", x: 16, y: 30 },
              { id: "B", label: "B", x: 38, y: 18 },
              { id: "C", label: "C", x: 38, y: 65 },
              { id: "D", label: "D", x: 68, y: 25 },
              { id: "E", label: "E", x: 84, y: 68 },
              { id: "F", label: "F", x: 86, y: 24 },
            ],
            edges: [
              { from: "A", to: "B", weight: 2 },
              { from: "A", to: "C", weight: 5 },
              { from: "B", to: "C", weight: 1 },
              { from: "D", to: "E", weight: 3 },
              { from: "E", to: "F", weight: 2 },
            ],
          },
        };
      }
      return {
        label: "Atalho enganoso (menos arestas é mais caro que caminho longo)",
        input: {
          kind: "graph",
          directed: false,
          weighted: mod.slug === "dijkstra",
          startNode: "A",
          targetNode: "E",
          nodes: [
            { id: "A", label: "A", x: 14, y: 50 },
            { id: "B", label: "B", x: 38, y: 22 },
            { id: "C", label: "C", x: 62, y: 22 },
            { id: "D", label: "D", x: 50, y: 78 },
            { id: "E", label: "E", x: 86, y: 50 },
          ],
          edges: [
            { from: "A", to: "D", weight: 9 },
            { from: "D", to: "E", weight: 9 },
            { from: "A", to: "B", weight: 2 },
            { from: "B", to: "C", weight: 2 },
            { from: "C", to: "E", weight: 2 },
            { from: "B", to: "D", weight: 3 },
          ],
        },
      };
    }

    case "dp-fib": {
      const match = prompt.match(/\b(\d{1,2})\b/);
      const parsed = match ? Math.min(28, Math.max(0, Number(match[1]))) : 12;
      return {
        label: `Cálculo tabulado de F(${parsed})`,
        input: { kind: "dp-fib", n: parsed },
      };
    }

    case "dp-knapsack": {
      return {
        label: "Armadilha gulosa (item mais valioso sozinho perde para dupla ótima)",
        input: {
          kind: "dp-knapsack",
          capacity: 10,
          items: [
            { name: "Servidor", weight: 9, value: 16 },
            { name: "SSD", weight: 5, value: 10 },
            { name: "RAM", weight: 5, value: 10 },
            { name: "Cabo", weight: 2, value: 3 },
          ],
        },
      };
    }

    case "dp-lcs": {
      if (q.includes("sem ") || q.includes("vazi") || q.includes("diferent")) {
        return {
          label: "Strings disjuntas (LCS vazia = 0)",
          input: { kind: "dp-lcs", textA: "ABCD", textB: "WXYZ" },
        };
      }
      return {
        label: "Sequência genética com múltiplos alinhamentos",
        input: { kind: "dp-lcs", textA: "GATCBTAG", textB: "ATCBATGA" },
      };
    }

    default: {
      const _exhaustive: never = mod.inputKind;
      return _exhaustive;
    }
  }
}

export function buildLocalTutorResponse(
  mod: AlgorithmModule,
  payload: TutorRequestPayload
): TutorResponsePayload {
  const { stepContext, mode, question } = payload;
  const codeLine =
    mod.pseudocode[stepContext.activeLine - 1] ?? mod.pseudocode[0] ?? "";
  const categoryName = CATEGORY_LABELS[mod.category];
  const progressPct =
    stepContext.totalSteps > 1
      ? Math.round(
          (stepContext.stepIndex / (stepContext.totalSteps - 1)) * 100
        )
      : 100;

  if (mode === "generate-input") {
    const generated = synthesizeInputFromPrompt(mod, question);
    return {
      engine: "local-pedagogical",
      answer: `Preparei o cenário **"${generated.label}"** para **${mod.name}**. Clique em *Aplicar entrada gerada* abaixo para carregar o caso diretamente no visualizador e inspecionar o passo a passo.`,
      highlights: [
        `Complexidade no pior caso: ${mod.complexity.worst}`,
        `Invariante monitorada: ${mod.invariant}`,
      ],
      generatedInput: generated,
    };
  }

  if (mode === "quiz") {
    const quizByCategory: Record<AlgorithmModule["category"], TutorQuiz> = {
      sorting: {
        prompt: `Em ${mod.name}, por que acompanhamos a invariante "${mod.invariant}" a cada passo?`,
        options: [
          "Porque ela garante qual parte do vetor já cumpre a propriedade de ordem antes do término.",
          "Porque elimina a necessidade de qualquer comparação entre elementos.",
          "Porque transforma qualquer algoritmo quadrático em tempo constante O(1).",
        ],
        answerIndex: 0,
        explanation: `${mod.name} opera mantendo "${mod.invariant}". No pior caso custa ${mod.complexity.worst} em tempo e ${mod.complexity.space} em espaço auxiliar.`,
      },
      searching: {
        prompt: `Qual fator define quantas posições ${mod.name} descarta a cada comparação?`,
        options: [
          "O tamanho da memória RAM física da máquina.",
          `A pré-condição estrutural do vetor e a estratégia de avanço (${mod.complexity.worst} no pior caso).`,
          "A cor das células renderizadas na interface.",
        ],
        answerIndex: 1,
        explanation: `Em ${mod.name}, cada verificação na linha "${codeLine.trim()}" usa a estrutura do espaço de busca, resultando em custo ${mod.complexity.worst} no pior caso.`,
      },
      graphs: {
        prompt: `No passo ${stepContext.stepIndex + 1} de ${mod.name}, qual é o papel da fronteira de exploração?`,
        options: [
          "Apagar vértices já visitados para repetir ciclos infinitos.",
          "Ordenar os rótulos alfabeticamente ignorando as arestas.",
          "Controlar a ordem exata em que os próximos vértices alcançáveis serão expandidos.",
        ],
        answerIndex: 2,
        explanation: `A estrutura de fronteira diferencia BFS (fila em camadas), DFS (pilha em profundidade) e Dijkstra (menor distância acumulada), mantendo custo ${mod.complexity.worst}.`,
      },
      dp: {
        prompt: `Por que ${mod.name} preenche uma tabela em vez de recalcular chamadas recursivas puras?`,
        options: [
          "Para reaproveitar subproblemas sobrepostos em O(1) após calculá-los uma única vez.",
          "Porque tabelas consomem zero bytes de memória em qualquer entrada.",
          "Para sortear resultados aproximados sem verificar casos-base.",
        ],
        answerIndex: 0,
        explanation: `A programação dinâmica evita recomputação exponencial memorizando subproblemas na tabela (tempo ${mod.complexity.worst}, espaço ${mod.complexity.space}).`,
      },
      gulosos: {
        prompt: `O que precisa ser verdade para a escolha gulosa de ${mod.name} levar ao ótimo?`,
        options: [
          "Que a melhor escolha local preserve uma solução ótima para o restante.",
          "Que toda entrada já esteja ordenada antes da execução.",
          "Que nenhuma opção precise ser comparada.",
        ],
        answerIndex: 0,
        explanation: `A estratégia gulosa só é segura quando a escolha local preserva o ótimo global. No pior caso, o custo informado é ${mod.complexity.worst}.`,
      },
      arvores: {
        prompt: `Qual propriedade ${mod.name} precisa preservar ao escolher uma ligação?`,
        options: [
          "Formar ciclos para aumentar o número de caminhos.",
          "Manter a estrutura conectada sem ciclos ou preservar as menores distâncias conhecidas.",
          "Ignorar os pesos das arestas já visitadas.",
        ],
        answerIndex: 1,
        explanation: `${mod.name} atualiza a estrutura ou as distâncias preservando a propriedade de ótimo local antes de avançar.`,
      },
      ordem: {
        prompt: `Como ${mod.name} decide qual elemento pode aparecer antes dos demais?`,
        options: [
          "Sorteia uma posição ainda livre.",
          "Usa apenas a ordem alfabética dos rótulos.",
          "Respeita as dependências ou restrições entre vértices vizinhos.",
        ],
        answerIndex: 2,
        explanation: `Cada escolha precisa respeitar as restrições do problema. O custo registrado para ${mod.name} é ${mod.complexity.worst}.`,
      },
      fluxo: {
        prompt: `Quando uma nova escolha pode ser feita em ${mod.name}?`,
        options: [
          "Quando ainda existe capacidade residual compatível com as regras do problema.",
          "Somente depois de reiniciar toda a rede.",
          "Quando não há mais caminho ou par possível.",
        ],
        answerIndex: 0,
        explanation: `A busca continua enquanto houver capacidade ou caminho de aumento. O custo informado é ${mod.complexity.worst}.`,
      },
      estrutura: {
        prompt: `O que ${mod.name} observa para descobrir uma propriedade do grafo?`,
        options: [
          "Apenas o desenho, sem considerar as ligações.",
          "As relações entre vértices e arestas, como conectividade, graus e ciclos.",
          "Somente a quantidade de memória do computador.",
        ],
        answerIndex: 1,
        explanation: `A estrutura do grafo é definida pelas ligações entre vértices, não pela posição em que eles aparecem na tela.`,
      },
    };

    const quiz = quizByCategory[mod.category];
    return {
      engine: "local-pedagogical",
      answer: `Desafio rápido sobre **${mod.name}** no passo ${stepContext.stepIndex + 1}/${stepContext.totalSteps}:`,
      highlights: [
        `Linha ativa (${stepContext.activeLine}): ${codeLine.trim()}`,
        `Operações acumuladas até aqui: ${stepContext.totalOperations}`,
      ],
      quiz,
    };
  }

  if (mode === "counterfactual") {
    return {
      engine: "local-pedagogical",
      answer:
        `Se dobrássemos o tamanho da entrada em **${mod.name}** (${categoryName}), o custo seguiria a curva **${mod.complexity.worst}** no pior caso (médio: ${mod.complexity.average}, melhor: ${mod.complexity.best}). ` +
        `Agora você está em ${progressPct}% da execução com **${stepContext.totalOperations} operações** (${stepContext.comparisons} comparações e ${stepContext.writes} escritas/atualizações). ` +
        `Compare no gráfico logo abaixo como essa taxa cresce frente aos outros algoritmos de ${categoryName.toLowerCase()}.`,
      highlights: [
        `Espaço auxiliar exigido: ${mod.complexity.space}`,
        `Estado atual das variáveis: ${formatVars(stepContext.variables)}`,
        `Invariante preservada: ${mod.invariant}`,
      ],
    };
  }

  // Default mode: "explain" (contextual to user question + live step)
  const lowerQ = question.trim().toLowerCase();
  let customFocus = "";
  if (lowerQ.length > 0) {
    if (
      lowerQ.includes("complexidade") ||
      lowerQ.includes("custo") ||
      lowerQ.includes("big o") ||
      lowerQ.includes("lento") ||
      lowerQ.includes("rápido") ||
      lowerQ.includes("rapido")
    ) {
      customFocus = ` Sobre sua pergunta de custo: **${mod.name}** tem melhor caso **${mod.complexity.best}**, caso médio **${mod.complexity.average}** e pior caso **${mod.complexity.worst}**, usando **${mod.complexity.space}** de memória auxiliar.`;
    } else if (
      lowerQ.includes("espaço") ||
      lowerQ.includes("espaco") ||
      lowerQ.includes("memória") ||
      lowerQ.includes("memoria")
    ) {
      customFocus = ` Quanto à memória: **${mod.name}** opera com complexidade espacial **${mod.complexity.space}**${mod.complexity.stable !== undefined ? ` e é ${mod.complexity.stable ? "estável (preserva ordem relativa de chaves iguais)" : "não-estável"}` : ""}.`;
    } else if (lowerQ.includes("invariante") || lowerQ.includes("prova") || lowerQ.includes("correto")) {
      customFocus = ` A corretude se apoia na invariante: *"${mod.invariant}"*.`;
    } else {
      customFocus = ` O motor pedagógico local não responde perguntas livres como "${question.trim()}"; ele explica o passo atual. Para uma resposta específica, pergunte sobre complexidade, memória ou invariante, ou use os botões acima.`;
    }
  }

  return {
    engine: "local-pedagogical",
    answer:
      `No **passo ${stepContext.stepIndex + 1} de ${stepContext.totalSteps}** (${progressPct}%), **${mod.name}** executa a linha ${stepContext.activeLine} (\`${codeLine.trim()}\`): ${stepContext.narration}` +
      customFocus,
    highlights: [
      `Variáveis no passo: ${formatVars(stepContext.variables)}`,
      `Placar parcial: ${stepContext.comparisons} comparações · ${stepContext.writes} escritas · ${stepContext.totalOperations} ops totais`,
      `Invariante: ${mod.invariant}`,
    ],
  };
}

export async function tryCloudLlmResponse(
  mod: AlgorithmModule,
  payload: TutorRequestPayload
): Promise<TutorResponsePayload | null> {
  const openAiKey = process.env.OPENAI_API_KEY?.trim();
  if (!openAiKey) {
    return null;
  }

  const codeLine =
    mod.pseudocode[payload.stepContext.activeLine - 1] ?? "";
  const systemPrompt =
    "Você é o Tutor do Laboratório de Algoritmos. Responda em português brasileiro claro, direto e didático em no máximo 4 frases curtas, explicando o passo atual sem inventar dados.";
  const userPrompt = [
    `Algoritmo: ${mod.name} (pior caso ${mod.complexity.worst}, espaço ${mod.complexity.space})`,
    `Invariante: ${mod.invariant}`,
    `Passo ${payload.stepContext.stepIndex + 1}/${payload.stepContext.totalSteps}, linha ${payload.stepContext.activeLine}: ${codeLine}`,
    `Narração do passo: ${payload.stepContext.narration}`,
    `Variáveis: ${formatVars(payload.stepContext.variables)}`,
    `Modo: ${payload.mode} | Pergunta do aluno: ${payload.question || "Explique este passo"}`,
  ].join("\n");

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${openAiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0.3,
        max_tokens: 260,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) return null;
    const raw: unknown = await response.json();
    if (typeof raw !== "object" || raw === null || !("choices" in raw)) {
      return null;
    }
    const choices = raw.choices;
    if (!Array.isArray(choices) || choices.length === 0) return null;
    const first: unknown = choices[0];
    if (typeof first !== "object" || first === null || !("message" in first)) {
      return null;
    }
    const msg = first.message;
    if (
      typeof msg !== "object" ||
      msg === null ||
      !("content" in msg) ||
      typeof msg.content !== "string"
    ) {
      return null;
    }

    const fallback = buildLocalTutorResponse(mod, payload);
    return {
      ...fallback,
      engine: "cloud-llm",
      answer: msg.content.trim(),
    };
  } catch {
    return null;
  }
}
