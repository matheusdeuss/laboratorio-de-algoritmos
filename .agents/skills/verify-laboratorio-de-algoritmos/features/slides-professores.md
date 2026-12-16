# Montador de slides e embed

O montador para professores (`/professores`) permite configurar um slide interativo para qualquer aula pronta, alternar entre quatro formatos de saída (código iframe HTML, link direto, arquivo HTML offline e imagem PNG) e abrir o player em tela cheia em `/embed/[slug]`.

## Sub-features

- `slides-config` altera `Algoritmo`, `Exemplo`, passo inicial, checkboxes em `Mostrar no slide`, `Fundo` (`Escuro`/`Claro`) e `Tamanho` (`Slide inteiro`/`Metade do slide`), refletindo na prévia ao vivo.
- `slides-saidas` alterna entre `Código para slide HTML`, `Link`, `Arquivo sem internet` e `Imagem do passo`, atualizando o textarea `Texto para copiar` e o botão de ação (`Copiar código`, `Copiar link`, `Baixar arquivo`, `Baixar imagem`).
- `slides-embed` abre a URL `/embed/<slug>?...` sem o cabeçalho global (`Topo`), com controles `Anterior`, `Avançar`/`Mostrar resposta`/`Começar de novo`, `Reproduzir`/`Pausar` e `Reiniciar`, além de navegação por teclado (`ArrowRight`, `PageDown`, `Space`, `ArrowLeft`, `PageUp`, `R`).

## How to get to it (user POV)

- Clique em `Para professores` na navegação principal do cabeçalho.
- Clique em `Montar um slide` na seção `Dá aula? Leve a animação para o seu slide` na página inicial (`/`).
- Clique em `Levar para o slide` no cabeçalho de qualquer aula (`/aula/[slug]`), que abre `/professores?algoritmo=<slug>`.
- Clique em `Ver slide de exemplo` ou `Ver slide com pergunta` na seção `Três usos em sala` em `/professores`.
- Acesse diretamente `/professores` ou `/embed/<slug>` (ex.: `/embed/bubble-sort?perguntar=1`).

## Driving it with openbot_browser

Preconditions:

- O servidor local está saudável (`lab-verify.sh doctor --run-id "$RUN_ID"` retorna `DOCTOR_STATUS=HEALTHY`).
- A aba de verificação está em `http://127.0.0.1:<PORT>/professores`.

- **Configurar algoritmo e opções.** Selecione `Merge Sort` em `Algoritmo` (`openbot_browser.select_option` com `role: "combobox", name: "Algoritmo", exact: true` para não colidir com `Buscar algoritmo`), altere `Fundo` para `Claro` e `Tamanho` para `Metade do slide`. A prévia do slide atualiza o título para `Merge Sort` e aplica o tema claro sem pseudocódigo lateral.
- **Inspecionar saída Link.** No grupo `Como você vai usar`, clique em `role: "button", name: "Link"`. O campo `role: "textbox", name: "Texto para copiar"` exibe uma URL contendo `/embed/merge-sort` com `fundo=claro` e `tamanho=metade`, e o botão primário muda para `Copiar link`.
- **Abrir embed gerado.** Navegue para a URL lida de `Texto para copiar` (`openbot_browser.navigate`). A página abre sem a barra `Navegação principal`, exibe o heading `h2` `Merge Sort` e o indicador `passo <k> de <N>`.
- **Controlar player em tela cheia.** Clique em `role: "button", name: "Avançar"` (ou pressione `ArrowRight`). Quando o modo `Perguntar à turma antes de cada resultado` estiver ativo em um passo de comparação, aparece `Turma: o que acontece agora?` e o botão muda para `Mostrar resposta`; clique novamente para avançar o passo.
- **Proof.** Salve snapshots ARIA e screenshots do montador em `/professores` (com a URL gerada visível) e do player em `/embed/merge-sort?...` em `/tmp/verify-laboratorio-de-algoritmos/$RUN_ID/evidence/slides-professores/`.

## Gotchas

- Em `/professores` existem dois controles com papel `combobox` cujo nome contém `algoritmo`: `Buscar algoritmo` (no cabeçalho) e `Algoritmo` (no formulário). Passe `exact: true` (ou use o `ref` do snapshot) ao selecionar `Algoritmo`.
- No modo `Metade do slide`, o pseudocódigo fica oculto na prévia e `codigo=0` é forçado na URL de embed, no `SlidePlayer` e no HTML offline, mesmo que a caixa `Pseudocódigo (slide inteiro)` esteja marcada.
- O botão `Copiar código` / `Copiar link` usa `navigator.clipboard.writeText`; em contexto HTTP sem permissão de clipboard, o status pode retornar `Selecione e copie` em vez de `Copiado` — valide sempre o conteúdo do textarea `Texto para copiar`.
- As saídas `Arquivo sem internet` e `Imagem do passo` disparam download no navegador (`Arquivo baixado` / `Imagem baixada`); verifique o status retornado e o conteúdo do textarea `Texto para copiar` (note que em `Arquivo sem internet`, o textarea exibe `<slug>-<preset>.html` enquanto o arquivo efetivamente baixado usa `<slug>-slide.html` ou `<slug>-metade.html`).
- A rota `/embed/<slug>` para slugs `em-construcao` ou inexistentes retorna 404.
