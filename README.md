# Laboratório de Algoritmos

Aplicação web interativa em **Next.js 16 + TypeScript** que anima algoritmos passo a passo, destaca o pseudocódigo sincronizado, compara curvas reais de operações por tamanho de entrada e inclui **Modo Arena (Duelo Lado a Lado)** e **Tutor Inteligente** no servidor.

## Como este projeto é construído

Este projeto é construído de forma **agêntica e dinâmica** por meio do **OpenBot**: o Matheus define o desafio e deixa a execução com uma equipe de agentes (bots), sem interferir no dia a dia.

- **Sem intervenção humana no fluxo:** o Matheus não escreve código, não revisa e não abre *pull requests*. Implementação, correção, revisão de código, revisão de segurança, QA e *merge* ficam sob responsabilidade dos bots.
- **Ciclo dinâmico:** cada agente assume um papel (implementação, revisão, QA, entrega) e o trabalho se reorganiza conforme os achados de cada etapa, em PRs pequenos revisados antes de ir para a `main`.
- **Histórico como registro:** commits e PRs deste repositório são autoria dos agentes e documentam esse processo.

## Algoritmos Disponíveis (12 Módulos Isolados)

1. **Ordenação (`lib/algorithms/sorting/`)**
   - `bubble-sort` — Bubble Sort ($O(n^2)$ pior/médio, $O(n)$ melhor caso com parada antecipada)
   - `merge-sort` — Merge Sort ($O(n \log n)$ garantido)
   - `quick-sort` — Quick Sort ($O(n \log n)$ médio)
2. **Busca (`lib/algorithms/searching/`)**
   - `linear-search` — Busca Linear ($O(n)$)
   - `binary-search` — Busca Binária ($O(\log n)$)
   - `jump-search` — Busca por Saltos / Jump Search ($O(\sqrt{n})$)
3. **Grafos (`lib/algorithms/graphs/`)**
   - `bfs` — Busca em Largura / BFS ($O(V + E)$)
   - `dfs` — Busca em Profundidade / DFS ($O(V + E)$)
   - `dijkstra` — Algoritmo de Dijkstra ($O((V + E) \log V)$)
4. **Programação Dinâmica (`lib/algorithms/dp/`)**
   - `fibonacci-dp` — Fibonacci Tabulado ($O(n)$)
   - `knapsack-01` — Mochila 0/1 ($O(n \cdot W)$)
   - `lcs` — Maior Subsequência Comum / LCS ($O(m \cdot n)$)

## Como Rodar Localmente

Pré-requisitos: **Node.js 20+** e **npm**.

```bash
# 1. Instalar dependências exatas
npm ci

# 2. Subir o servidor de desenvolvimento (http://localhost:3000)
npm run dev
```

## Scripts de Qualidade e Build

```bash
# Checagem estrita de tipos (TypeScript)
npm run lint

# Suíte automatizada de testes (contrato, 12 algoritmos, bordas e API de IA)
npm test

# Build otimizado de produção
npm run build
```

## Arquitetura e Isolamento

- **Contrato comum (`lib/types.ts`):** uniões discriminadas estritas para entradas (`AlgorithmInput`), quadros visuais (`VisualState`) e resultados (`AlgorithmOutcome`).
- **Isolamento contra falhas (`lib/runner.ts` + `components/AlgorithmErrorBoundary.tsx`):** cada algoritmo roda sobre cópia profunda da entrada com teto de passos (`MAX_TRACE_STEPS = 2500`) e barreira de erro em React; uma falha em qualquer módulo não derruba o restante do site.
- **Tutor Inteligente (`app/api/ai-tutor/route.ts`):** rota exclusiva no servidor com *rate limit* por IP (janela deslizante) e validação de tamanho/esquema. Funciona **sem necessidade de API paga nem chave configurada** através do motor pedagógico contextual local, aceitando opcionalmente `OPENAI_API_KEY` apenas em variável de ambiente do servidor.
