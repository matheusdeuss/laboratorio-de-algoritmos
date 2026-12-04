# Especificação de construção: Laboratório de Algoritmos (design v2)
Fonte: arquivos em `project/` (copiados do link público do design em 2026-12-03). Valores lidos do código-fonte, não de captura. Sistema comparado: só a lista "Estilo" do briefing (o design não tem arquivo de tokens).
Cópia: `support.js` (runtime do design) não pôde ser baixado; `project/motor.bundle.js` é o motor (no HTML aparece como `/_blob/d18a...`). Os `.dc.html` servem de leitura; não rodam sozinhos.

## 1. Divergências briefing x design (resolver antes da fase 1)
1. `docs/design/` não existe na `main` (4e5a4bb). Copiar `project/` para lá na fase 0.
2. Briefing: "12 módulos, 4 trilhas já no design". Design: catálogo de 32 em 9 trilhas, página Análise pronta. Só 12 executam; os 20 novos são texto (`pronto:false`, lista `previstos` no motor).
3. MaxMin: briefing diz trilha Divisão e Conquista (não existe no design); o motor o põe em `searching`.
4. `/embed/[slug]` é usado pelo Montador (parâmetros exemplo, passo, codigo, narracao, controles, perguntar, fundo, tamanho) e falta nas rotas do briefing.
5. Fontes reais: Gabarito 500-800, Atkinson Hyperlegible **Next** 400-700, Atkinson Hyperlegible **Mono** 400/600.
6. Rodapé e contagens "32 algoritmos em 9 trilhas": calcular só com módulos prontos (variante `conteudo="hoje"` do design).
7. Dados fixos de exemplo no design, que não podem ir literais: "Continue de onde parou" (Início), "Em andamento: etapa 2 de 4" no bubble-sort (Trilha), barras 64 x 40 (Início). Não há `localStorage` no design: progresso é a construir; sem progresso, esconder o cartão (`visita="primeira"`).

## 2. Páginas e componentes (todos "custom"; nome = arquivo)
| Rota | Arquivo | Conteúdo |
|---|---|---|
| `/` | Main | Topo, herói com Slide (bubble-sort, passo inicial 4, sem código), retorno, 4 disciplinas, 9 perguntas com Capa, 4 etapas, chamadas Arena e Professores, rodapé |
| `/trilhas` | Trilhas | filtro por disciplina (botões aria-pressed), select de trilha, busca sem acento, seções com cartões Capa; vazio: "Nenhum algoritmo neste filtro" + "Limpar filtro" |
| `/trilhas/[id]` | Trilha | faixa na cor da trilha, pré-requisitos, lista de aulas, gráfico de crescimento (oculto sem módulo executável) |
| `/aula/[slug]` | Aula | trilho lateral, 4 etapas, abas Código/Tutor, diálogos Apresentar e Levar para o slide |
| `/arena` | Arena | selects Problema, 1º, 2º, Entrada; 2 Palcos; veredito. 8 problemas no motor (`problemas`) |
| `/analise` | Analise | contador de laços (5 tipos, n 1-64), classes (n, n log n, n², 2ⁿ; escala log; 10^6 op/s), recorrências (dividir: a 1-16, b 2-8, c 0-4, k 0-2; diminuir: a 1-4, c 0-3) |
| `/professores` | Professor + Montador | montador, 4 saídas (iframe, link, HTML único, PNG), 3 usos, tabela de formatos |
| `/embed/[slug]` | Slide | 16:9 ou 8:9, tema claro/escuro |
| pronto:false | AulaEmConstrucao | título, texto, "Ver todas as trilhas" |
Compartilhados: Topo, Capa (SVG 320x180 por slug, 32 desenhos), Palco, PalcoDuplo.

## 3. Layout e redimensionamento
- Contêiner: max-width 1760px (Arena 1920px), lateral clamp(16px,2.4vw,48px). Sem nenhum `@media`: tudo é flex-wrap, grid auto-fit/fill e clamp.
- Aula: padding 16px clamp(16px,1.6vw,36px), gap 20; trilho flex 1 0 220px; principal 999 1 620px; passo a passo: palco 999 1 440px, painel 1 1 clamp(300px,25vw,520px).
- Arena: 2 colunas repeat(auto-fit,minmax(min(420px,100%),1fr)), gap 16.
- Palco: `container-type:size`, medidas em cqh/cqw; altura na Aula clamp(240px,calc(100vh - 440px),900px), "Sua vez" 100vh-320px, Arena clamp(200px,calc(100vh - 540px),760px). PalcoDuplo: auto-fit min 260px, gap 16.
- Raios: 12-14 controles, 18 veredito, 24 painéis, 28 blocos grandes, 4 barras. Sombra: só o sublinhado de aba/nav `inset 0 -3px 0 #2A45E8`.

## 4. Palco (contrato visual)
- kinds desenhados: `bars`, `search`, `graph`, `dp-table`, `duplo`. Kinds `sorting`, `searching` etc. no motor são entrada/resultado, não visual.
- Barras: default, comparing, swapping, pivot, subarray, sorted; fora do intervalo opacidade .55; vazio "Vetor vazio: nada a ordenar".
- Busca: default, window, checking, eliminated (.4), found. Tabela: empty, computing, dependency, computed, optimal, covered; célula min 26px, rolagem horizontal.
- Grafo, nós: unvisited, start, target, frontier, current, visited, path; arestas: default, tree, relaxed, active, path, saturated, residual (tracejada 8 8). Extensões já previstas: directed (ida e volta curvas), weighted, capacities/flows ("f/c"), nodeColors (6 cores, depois repete: mostrar "cor N"), nodeLabels, groups, frontierLabel, summaryBadge. Ver PalcoExemplos.
- Cores escuro / claro: base #5F6E9C/#AEB9D4; célula #2A3861/#E6EAF4; amarelo #FFCB52/#FFB81F; rosa #FF8DBB/#F0588F; lilás #C9A6FF/#A97BF5; azul #8CCBFF/#5AB0F5; verde #86DDB0/#35B57E; laranja #FFAE7A/#FF9557; cinza #9AA6C8/#8D9ABD.

## 5. Estados dos elementos interativos
| Elemento | padrão | ativo/selecionado | hover / foco / pressionado | desabilitado | carregando / vazio / erro |
|---|---|---|---|---|---|
| Links | #2A45E8 | nav: aria-current + sublinhado | hover #10182F; foco e pressionado não definidos | - | - |
| Botão primário/contorno | #2A45E8 ou borda 2px #10182F | - | não definidos | não definido (Anterior no 1º passo e Próximo no último só travam o índice) | - |
| Etapas, filtros, blocos | fundo #FFFFFF borda #D8DEEB | fundo #10182F texto branco; aria-current/pressed | não definidos | - | - |
| Reproduzir | "Reproduzir" | "Pausar" | não definidos | - | no último passo recomeça |
| Entrada da aula | borda #8390B0 | - | não definidos | - | erro/aviso role=alert #FFE3EC/#8A1238; mantém execução anterior |
| Opção do quiz | borda #C4CDE0 | certa #D3F3E1/#12724A; errada escolhida #FFE9B8/#B5791A; trava após resposta | não definidos | - | fim: "Você acertou X de N" |
| Tutor | texto-guia | aba aria-pressed | não definidos | - | pergunta vazia ignorada; sem estado de erro |
| Arena | "Iniciar duelo" | "Pausar", "Duelar de novo" | não definidos | - | "Carregando a Arena."; "X não aceita esta entrada." |
| Copiar/baixar | rótulo por saída | "Copiado" | não definidos | - | "Selecione e copie"; "Disponível no site" é marcador: implementar download |
Carregando: "Carregando a aula/trilha/a Arena/o algoritmo." Com módulos em TypeScript no build, esses estados quase somem.
Falta no design (decisão de quem constrói/aprova): slug inexistente (404), grafo sem entrada válida, falha de módulo (a `main` atual tem Error Boundary: manter).

## 6. Teclado, movimento
- Aula e Arena (com foco na área): Espaço toca/pausa, setas mudam passo, R reinicia. Slide: também PageDown/PageUp; Espaço avança.
- Autoplay: Aula 1400/800/300 ms; Arena 500 ms; Slide 900 ms, para na pergunta ("Turma: o que acontece agora?", botão "Mostrar resposta").
- Transições: 0.25s ease (barras, células, nós), 0.35s (barras da Trilha).
- Movimento reduzido: o design não define. Proposta a aprovar: sem transições; autoplay só por ação do usuário (já é assim).

## 7. Conteúdo
- pt-BR; números com toLocaleString('pt-BR'), decimal com vírgula; null/infinito = ∞; subsequência vazia = ∅; números grandes "a,b × 10ⁿ".
- Texto longo: text-wrap balance/pretty; pseudocódigo pre-wrap; narração reserva min-height 54px (50 na Arena); rótulo de linha de tabela corta sem reticências (17cqw se > 4 letras, senão 7cqw).
- Limites de entrada: usar os parsers do motor (`lib/inputParser`). A `main` já recusa alvo fora de -999..999 ou decimal (PR #7): conferir que o motor do design faz o mesmo antes de substituir.
- Previsão: até 5 perguntas geradas dos passos; com menos de 3 distratores possíveis a pergunta é pulada, e zero perguntas não tem tela: tratar.

## 8. Notas curtas de usabilidade
- Alvos abaixo dos 48px do briefing (lista no anexo B); slider tem 30px.
- Borda de campo #8390B0 sobre #F4F6FB: 2,95:1 (mínimo 3:1 para controle).
- Nenhum estilo de foco; manter foco visível do navegador no mínimo.
- Diálogos da Aula: role=dialog sem aria-modal, Esc ou prisão de foco.
- "Buscar algoritmo" no Topo é só um link para Trilhas.

## 9. Perguntas abertas
| Pergunta | Quem responde |
|---|---|
| O briefing diz "Rascunho para aprovação": está aprovado? | matheusdeus |
| MaxMin fica em Busca ou ganha trilha Divisão e Conquista? | matheusdeus |
| `/embed` e exportação HTML/PNG entram agora (trilha 4 é a última prioridade)? | matheusdeus |
| Seguir 48px ou os 44/46px do design? Sugestão: 48px. | matheusdeus |
| Aprovar foco visível e movimento reduzido, ausentes no design? Sugestão: sim. | matheusdeus |
| O comportamento do motor do design difere da `main` (parsers, contagens, adversário do Quick Sort)? | Broto · Dev na fase 0; QA Tester confere |

## Anexo A: cores
No briefing: fundo #F4F6FB (12 usos), texto #10182F (120 usos), azul #2A45E8 (37 usos), amarelo #FFCB52 (12 usos), verde #86DDB0 (3 usos).
Fora da lista (desvio; criar token com o valor exato, não trocar pelo próximo):
| Valor | Usos | Mais próximo no briefing (distância RGB) | Onde |
|---|---|---|---|
| #FFFFFF | 76 | fundo #F4F6FB | Analise, Arena, Aula, AulaEmConstrucao, Capa, ExemploSlide, Main, Montador, Palco, PalcoDuplo, Slide, Topo, Trilha, Trilhas |
| #47506B | 39 | texto #10182F | Analise, Arena, Aula, AulaEmConstrucao, Main, Montador, Palco, PalcoExemplos, Professor, Slide, Topo, Trilha, Trilhas |
| #D8DEEB | 19 | fundo #F4F6FB | Analise, Aula, Capa, Main, Montador, Topo, Trilha, Trilhas |
| #8390B0 | 17 | verde #86DDB0 | Analise, Arena, Aula, Montador, Slide, Trilhas |
| #C9D1E8 | 7 | fundo #F4F6FB | Arena, Aula, Main, Palco, Slide |
| #C4CDE0 | 6 | fundo #F4F6FB | Aula, Montador, Professor |
| #6C7AA3 | 5 | verde #86DDB0 | Aula, Slide |
| #D3F3E1 | 4 | fundo #F4F6FB | Analise, Arena, Aula |
| #E6EAFD | 3 | fundo #F4F6FB | Arena, Aula |
| #FFE3EC | 2 | fundo #F4F6FB | Arena, Aula |
| #8A1238 | 2 | texto #10182F | Arena, Aula |
| #EDF0F8 | 2 | fundo #F4F6FB | Aula, Topo |
| #FFE9B8 | 2 | fundo #F4F6FB | Aula |
| #8CCBFF | 2 | verde #86DDB0 | Capa, Palco |
| #DFE4F0 | 2 | fundo #F4F6FB | Main |
| #5F6E9C | 2 | azul #2A45E8 | Palco |
| #AEB9D4 | 2 | verde #86DDB0 | Palco |
| #2A3557 | 1 | texto #10182F | Arena |
| #12724A | 1 | texto #10182F | Aula |
| #B5791A | 1 | amarelo #FFCB52 | Aula |
| #0A0F1F | 1 | texto #10182F | Aula |
| #FFB0CE | 1 | fundo #F4F6FB | Capa |
| #FF9F73 | 1 | amarelo #FFCB52 | Capa |
| #C3E368 | 1 | amarelo #FFCB52 | Capa |
| #C9B6FF | 1 | fundo #F4F6FB | Capa |
| #6FDDE0 | 1 | verde #86DDB0 | Capa |
| #E3CDA9 | 1 | amarelo #FFCB52 | Capa |
| #93A1F3 | 1 | verde #86DDB0 | Main |
| #2A3861 | 1 | texto #10182F | Palco |
| #FF8DBB | 1 | amarelo #FFCB52 | Palco |
| #C9A6FF | 1 | fundo #F4F6FB | Palco |
| #FFAE7A | 1 | amarelo #FFCB52 | Palco |
| #9AA6C8 | 1 | verde #86DDB0 | Palco |
| #E6EAF4 | 1 | fundo #F4F6FB | Palco |
| #FFB81F | 1 | amarelo #FFCB52 | Palco |
| #F0588F | 1 | amarelo #FFCB52 | Palco |
| #A97BF5 | 1 | verde #86DDB0 | Palco |
| #5AB0F5 | 1 | verde #86DDB0 | Palco |
| #35B57E | 1 | verde #86DDB0 | Palco |
| #FF9557 | 1 | amarelo #FFCB52 | Palco |
| #8D9ABD | 1 | verde #86DDB0 | Palco |
| #4A5A8C | 1 | azul #2A45E8 | Palco |
| #CBD4E8 | 1 | fundo #F4F6FB | Palco |
| #4B3F75 | 1 | texto #10182F | Palco |
| #E3D7FB | 1 | fundo #F4F6FB | Palco |

Tipo, raio, espaçamento: o briefing não tem tokens para eles: sem sistema para comparar. Tamanhos de texto recorrentes: 17, 16, 15, 19, 18, 21px; títulos em clamp (h1 28-44 na Aula, 38-64 Trilhas/Análise, 40-84 Início, 42-92 Trilha). Pesos 600/700/800.

## Anexo B: min-height abaixo de 48px
- Analise: 46px x1
- Arena: 46px x4
- Aula: 44px x8, 46px x10
- Main: 46px x1
- Montador: 46px x5, 44px x1
- Professor: 46px x3
- Topo: 44px x1
- Trilha: 44px x1
- Trilhas: 46px x1
