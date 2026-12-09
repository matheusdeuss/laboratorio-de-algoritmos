# Busca global e catálogo de trilhas

Busca global e catálogo de trilhas permitem localizar qualquer aula pronta pelo campo de busca no cabeçalho ou pela página `/trilhas` com filtros combinados de disciplina, trilha e texto, além de mostrar estado vazio recuperável quando não há resultados.

## Sub-features

- `busca-topo-atalho` foca o campo `Buscar algoritmo` ao pressionar `/` fora de campos editáveis.
- `busca-topo-sugestoes` lista até 6 aulas prontas em ordem de relevância (ignorando acentos e maiúsculas) e exclui aulas `em-construcao`.
- `busca-topo-teclado` navega sugestões com `ArrowDown`/`ArrowUp`, abre a aula com `Enter` e fecha o popover com `Escape`.
- `busca-topo-vazio` exibe `Nenhum algoritmo encontrado` e o link `Ver todas as trilhas` quando não há correspondência.
- `trilhas-filtros` filtra `/trilhas` por disciplina, seletor `Trilha` e busca textual, e restaura o catálogo com `Limpar filtro`.

## How to get to it (user POV)

- Clique no combobox `Buscar algoritmo` no cabeçalho superior em qualquer rota (exceto `/embed/*`).
- Pressione `/` em qualquer rota com cabeçalho enquanto o foco estiver fora de campos editáveis.
- Clique em `Trilhas` na navegação principal ou em `Ver todas as trilhas` na página inicial (`/`).
- Acesse diretamente `/trilhas` ou `/trilhas/<id>` (por exemplo, `/trilhas/sorting`).

## Driving it with openbot_browser

Preconditions:

- O servidor local está saudável (`lab-verify.sh doctor --run-id "$RUN_ID"` retorna `DOCTOR_STATUS=HEALTHY`).
- A aba de verificação está em `http://127.0.0.1:<PORT>/`.

- **Atalho de busca global.** Com o foco na página (fora de inputs), pressione `/`. Chame `openbot_browser.press` com `key: "/"`. O combobox `role: "combobox", name: "Buscar algoritmo"` recebe foco.
- **Sugestões sem acento.** Digite `dijkstra`. Chame `openbot_browser.type` no alvo `role: "combobox", name: "Buscar algoritmo"` com `text: "dijkstra"`. Aparece um `role: "listbox", name: "Sugestões de algoritmos"` contendo a opção `Dijkstra`.
- **Estado vazio no topo.** Substitua a busca por `algoritmo-inexistente`. O listbox exibe `Nenhum algoritmo encontrado` e o link `role: "link", name: "Ver todas as trilhas"`.
- **Abrir aula pela busca.** Limpe e digite `bubble`, depois pressione `Enter` (`openbot_browser.press` com `key: "Enter"`). A URL muda para `/aula/bubble-sort` e o heading principal `h1` exibe `Bubble Sort`.
- **Catálogo e filtros em `/trilhas`.** Clique em `role: "link", name: "Trilhas"` na navegação principal. Na página `/trilhas`, clique no botão `Estruturas de Dados` dentro do grupo `Filtrar por disciplina`, selecione `Grafos` em `Trilha` (`openbot_browser.select_option`), e confira que aparecem aulas da trilha `Grafos` (como `Busca em Largura (BFS)` e `Busca em Profundidade (DFS)`).
- **Estado vazio e limpeza em `/trilhas`.** Preencha `Buscar algoritmo` (input `#buscar-algoritmo`) com `zzzzzz`. Surge o heading `Nenhum algoritmo neste filtro` e o botão `Limpar filtro`. Clique em `role: "button", name: "Limpar filtro"`. Todas as trilhas voltam a ser exibidas.
- **Proof.** Capture o snapshot ARIA da lista de sugestões na busca do topo e do catálogo filtrado em `/trilhas`, mais screenshots (`openbot_browser.screenshot` com `save: true`), salvando ambos em `/tmp/verify-laboratorio-de-algoritmos/$RUN_ID/evidence/busca-e-trilhas/`.

## Gotchas

- Pressionar `/` quando um input, textarea ou select está focado digita `/` no campo em vez de mover o foco para `Buscar algoritmo`.
- Na página `/trilhas` existem dois campos de busca com o nome `Buscar algoritmo`: o combobox do cabeçalho (`role: "combobox"`) e o campo de filtro da página (`role: "searchbox"`, id `#buscar-algoritmo`). Use o papel correto para não dirigir o campo errado.
- A busca do topo só retorna as 27 aulas com status `pronto`; aulas `em-construcao` aparecem em `/trilhas`, mas não nas sugestões do topo.
- A rota `/embed/*` oculta o cabeçalho (`Topo`), então a busca global não existe nessa rota.
