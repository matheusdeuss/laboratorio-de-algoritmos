# Busca global e catálogo de trilhas

Busca global e catálogo de trilhas permitem localizar qualquer aula pronta pelo campo de busca no cabeçalho ou pela página `/trilhas` com filtros combinados de disciplina, trilha e texto, navegar para o detalhe de cada trilha em `/trilhas/[id]` com gráfico de crescimento, e recuperar-se de estados vazios.

## Sub-features

- `busca-topo-atalho` foca o campo `Buscar algoritmo` ao pressionar `/` fora de campos editáveis.
- `busca-topo-sugestoes` lista até 6 aulas prontas em ordem de relevância (ignorando acentos e maiúsculas) e exclui aulas `em-construcao`.
- `busca-topo-teclado` navega sugestões com `ArrowDown`/`ArrowUp`, abre a aula com `Enter` e fecha o popover com `Escape`.
- `busca-topo-vazio` exibe `Nenhum algoritmo encontrado` e o link `Ver todas as trilhas` quando não há correspondência.
- `trilhas-filtros` filtra `/trilhas` por disciplina (`Todas as disciplinas`, `Projeto e Análise de Algoritmos`, `Algoritmos em Grafos`), seletor `Trilha` e busca textual, e restaura o catálogo com `Limpar filtro`.
- `trilha-detalhe` abre `/trilhas/[id]` com breadcrumb `Você está em`, pré-requisitos (`O que você precisa saber antes`), lista ordenada `Aulas` (com `Abrir aula`, `Continuar`, `Rever aula` ou `Ver previsão` para `em-construcao`) e, nas trilhas com pelo menos uma aula pronta, o gráfico interativo `O que acontece quando a entrada cresce?`.

## How to get to it (user POV)

- Clique no combobox `Buscar algoritmo` no cabeçalho superior em qualquer rota (exceto `/embed/*`).
- Pressione `/` em qualquer rota com cabeçalho enquanto o foco estiver fora de campos editáveis.
- Clique em `Trilhas` na navegação principal ou em `Ver todas as trilhas` na página inicial (`/`).
- Clique em `Ver a trilha` dentro de uma seção em `/trilhas`, ou em qualquer card de `Ou pela pergunta que você quer responder` na página inicial (`/`).
- Acesse diretamente `/trilhas` ou `/trilhas/<id>` (por exemplo, `/trilhas/sorting` ou `/trilhas/estrutura`).

## Driving it with openbot_browser

Preconditions:

- O servidor local está saudável (`lab-verify.sh doctor --run-id "$RUN_ID"` retorna `DOCTOR_STATUS=HEALTHY`).
- A aba de verificação está em `http://127.0.0.1:<PORT>/`.

- **Atalho de busca global.** Com o foco na página (fora de inputs), pressione `/`. Chame `openbot_browser.press` com `key: "/"`. O combobox `role: "combobox", name: "Buscar algoritmo"` recebe foco.
- **Sugestões sem acento.** Digite `dijkstra`. Chame `openbot_browser.type` no alvo `role: "combobox", name: "Buscar algoritmo"` com `text: "dijkstra"`. Aparece um `role: "listbox", name: "Sugestões de algoritmos"` contendo a opção `Dijkstra`.
- **Estado vazio no topo.** Substitua a busca por `algoritmo-inexistente`. O listbox exibe `Nenhum algoritmo encontrado` e o link `role: "link", name: "Ver todas as trilhas"`.
- **Abrir aula pela busca.** Limpe e digite `bubble`, depois pressione `Enter` (`openbot_browser.press` com `key: "Enter"`). A URL muda para `/aula/bubble-sort` e o heading principal `h1` exibe `Bubble Sort`.
- **Catálogo e filtros em `/trilhas`.** Clique em `role: "link", name: "Trilhas"` na navegação principal. Na página `/trilhas`, clique no botão `role: "button", name: "Algoritmos em Grafos"` dentro do grupo `Filtrar por disciplina`, selecione `Grafos` em `Trilha` (`openbot_browser.select_option`), e confira que aparecem aulas da trilha `Grafos` (como `Busca em Largura`, `Busca em Profundidade` e `Dijkstra`).
- **Estado vazio e limpeza em `/trilhas`.** Preencha o campo `role: "searchbox", name: "Buscar algoritmo"` (id `#buscar-algoritmo`) com `zzzzzz`. Surge o heading `Nenhum algoritmo neste filtro` e o botão `Limpar filtro`. Clique em `role: "button", name: "Limpar filtro"`. Todas as trilhas voltam a ser exibidas.
- **Detalhe da trilha `/trilhas/[id]`.** Na seção `Ordenação` de `/trilhas`, clique em `role: "link", name: "Ver a trilha"` (ou navegue para `/trilhas/sorting`). Confira o breadcrumb `Você está em` (`Trilhas` / `Ordenação`), o heading `h1` `Ordenação`, a lista `Aulas` com links `Abrir aula` e a seção `O que acontece quando a entrada cresce?`. Clique em outra opção dentro do grupo `role: "group", name: "Tamanho da entrada"` e confirme que a frase em `aria-live="polite"` atualiza.
- **Proof.** Capture o snapshot ARIA da lista de sugestões na busca do topo, do catálogo filtrado em `/trilhas` e da página `/trilhas/sorting`, mais screenshots (`openbot_browser.screenshot` com `save: true`), salvando tudo em `/tmp/verify-laboratorio-de-algoritmos/$RUN_ID/evidence/busca-e-trilhas/`.

## Gotchas

- Pressionar `/` quando um input, textarea ou select está focado digita `/` no campo em vez de mover o foco para `Buscar algoritmo`.
- Na página `/trilhas`, o grupo `Filtrar por disciplina` contém apenas `Todas as disciplinas`, `Projeto e Análise de Algoritmos` e `Algoritmos em Grafos` (os cards `Algoritmos e Programação` e `Estruturas de Dados` existem apenas na Home `/`).
- Na página `/trilhas` existem dois campos de busca com o nome `Buscar algoritmo`: o combobox do cabeçalho (`role: "combobox"`) e o campo de filtro da página (`role: "searchbox"`, id `#buscar-algoritmo`). Use o papel correto para não dirigir o campo errado.
- Em `/trilhas/[id]`, trilhas de comparação direta (`sorting`, `searching`, `graphs`) usam o grupo `Tamanho da entrada`; as demais trilhas com aulas prontas usam o grupo `Algoritmo`. Trilhas sem aulas prontas (como `/trilhas/estrutura`, onde todas as 4 aulas estão `em-construcao`) omitem a seção `O que acontece quando a entrada cresce?` e exibem `Em construção: o conteúdo ainda não executa.` com o link `Ver previsão`.
- A busca do topo só retorna as 27 aulas com status `pronto`; as 5 aulas `em-construcao` (`metodo-hungaro`, `componentes-pontes`, `euler-hamilton`, `planaridade`, `representacao`) aparecem em `/trilhas`, mas não nas sugestões do topo.
- A rota `/embed/*` oculta o cabeçalho (`Topo`), então a busca global não existe nessa rota.
