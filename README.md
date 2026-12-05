# Laboratório de Algoritmos

Plataforma em **Next.js 16 + TypeScript** para estudar algoritmos vendo cada passo: aulas em quatro etapas, Arena de comparação, página de Análise de custo e um montador de slides interativos para professores. Tudo roda no navegador, sem login, banco, chave de API ou serviço pago.

## Como este projeto é construído

Este projeto é construído de forma **agêntica e dinâmica** por meio do **OpenBot**: o Matheus define o desafio e deixa a execução com uma equipe de agentes (bots), sem interferir no dia a dia.

- **Sem intervenção humana no fluxo:** o Matheus não escreve código, não revisa e não abre *pull requests*. Implementação, correção, revisão de código, revisão de segurança, QA e *merge* ficam sob responsabilidade dos bots.
- **Ciclo dinâmico:** cada agente assume um papel (implementação, revisão, QA, entrega) e o trabalho se reorganiza conforme os achados de cada etapa, em PRs pequenos revisados antes de ir para a `main`.
- **Histórico como registro:** commits e PRs deste repositório são autoria dos agentes e documentam esse processo.

## O que existe

| Rota | O que faz |
|---|---|
| `/` | Início: disciplinas, "continue de onde parou" e atalhos |
| `/trilhas` e `/trilhas/[id]` | Catálogo com filtros e busca; uma página por trilha |
| `/aula/[slug]` | Ideia, Passo a passo, Sua vez e Custo, com Tutor local baseado em regras |
| `/arena` | Dois algoritmos com a mesma entrada |
| `/analise` | Contagem de laços, classes de crescimento e recorrências |
| `/professores` | Montador de slide: código para slide HTML, link, arquivo HTML sem internet e imagem |
| `/embed/[slug]` | O slide em tela cheia |

São 27 aulas prontas e 5 em construção. A lista completa e as pendências estão em [`STATUS.md`](STATUS.md). O protótipo de design usado como referência está em [`docs/design/`](docs/design/).

O progresso do aluno fica no `localStorage` do navegador.

## Como rodar

Pré-requisitos: **Node.js 20+** e **npm**.

```bash
npm ci
npm run dev   # http://localhost:3000
```

## Qualidade

```bash
npm run lint    # checagem de tipos
npm test        # contrato dos módulos, bordas e testes de propriedade
npm run build   # build de produção
```

## Arquitetura

- **Contrato comum (`lib/types.ts`):** entradas, quadros visuais e resultados em uniões discriminadas.
- **Um arquivo por algoritmo (`lib/algorithms/<área>/`):** cada módulo devolve passos prontos para desenhar; o registro fica em `lib/registry.ts` e o catálogo de aulas em `lib/catalog.ts`.
- **Isolamento de falhas (`lib/runner.ts`, `components/AlgorithmErrorBoundary.tsx`):** cada execução recebe uma cópia da entrada e tem teto de passos.
- **Tutor (`lib/aiTutorEngine.ts`):** regras locais; não faz chamadas de rede.
- **Slides (`lib/slide.ts`, `lib/slideExport.ts`):** o arquivo exportado é um HTML único que funciona sem internet.
