# Status da v2

Atualizado em 05/12/2026, branch `feat/v2-plataforma`. A v2 ainda não está na `main` nem em produção. Falhas de QA F1–F4 corrigidas; F5 (Desafios) mantido abaixo como pendência futura.

## Pronto

- Rotas `/`, `/trilhas`, `/trilhas/[id]`, `/aula/[slug]`, `/arena`, `/analise`, `/professores` e `/embed/[slug]`.
- Aula em quatro etapas, Tutor local, progresso no `localStorage`.
- Montador de slide com quatro saídas, incluindo HTML único que funciona sem internet.
- 27 aulas:
  - Ordenação: Bubble, Merge, Quick.
  - Busca: Linear, Binária, por Saltos, MaxMin (versões 1 a 4).
  - Grafos: BFS, DFS, Dijkstra.
  - Programação Dinâmica: Fibonacci, Mochila 0/1, LCS, Troco mínimo.
  - Gulosos: Seleção de Atividades, Mochila Fracionária, Troco guloso (e Kruskal, que também aparece aqui).
  - Árvores e caminhos mínimos: Prim, Kruskal, Bellman-Ford, Floyd-Warshall.
  - Ordem e cores: Ordenação Topológica (Kahn e DFS lado a lado), Coloração gulosa, Welsh-Powell.
  - Fluxo: Ford-Fulkerson, Edmonds-Karp, Emparelhamento bipartido.

## Não feito

| Item | Situação | Motivo |
|---|---|---|
| Método húngaro | em construção | corte por prioridade: módulo incompleto não é publicado |
| Componentes, pontes e articulações; Euler e Hamilton; Planaridade; Matriz e lista de adjacência | em construção | trilha Estrutura é a segunda leva |
| Desafios com instâncias geradas | não implementado | corte por prioridade; a etapa "Sua vez" cobre a previsão de passos |
| Teorema Mestre conferido com a Lista 07 e a Lista de Revisão | testado só com casos conhecidos | as listas não estavam disponíveis |
| Editor de ligações em BFS, DFS e Dijkstra | só exemplos prontos e escolha de origem e destino | comportamento mantido da v1 |

## Limites do que foi verificado

- Verificação feita em build de produção local, no Chromium, em 1366 px e 390 px.
- Não testado em aparelho físico, Firefox, Safari nem leitor de tela.
- O slide exportado foi testado em seis algoritmos, servido localmente e sem recursos externos.
- As fontes vêm do Google Fonts; sem internet, o slide usa a fonte do sistema.

## Decisões em aberto

- MaxMin ficou na trilha Busca, como no protótipo.
- Alvos de toque usam o mínimo de 48 px do briefing, mesmo onde o protótipo desenha 44 ou 46 px.
