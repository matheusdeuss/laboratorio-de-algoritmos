# Aula interativa em quatro etapas

A aula interativa (`/aula/[slug]`) conduz o aluno por quatro etapas (`Ideia`, `Passo a passo`, `Sua vez` e `Custo`), permitindo testar entradas personalizadas, consultar o Tutor local sem rede, projetar no modo apresentação e retomar o progresso pela página inicial, além de tratar aulas `em-construcao` e o redirecionamento legado `/algoritmos/[slug]`.

## Sub-features

- `aula-etapas` alterna entre `1 Ideia`, `2 Passo a passo`, `3 Sua vez` e `4 Custo` via botões do grupo `Etapas da aula` ou `Ver funcionando`.
- `aula-execucao` avança, volta, reproduz e reinicia passos da animação com sincronização do pseudocódigo e variáveis.
- `aula-entrada-validacao` aceita entrada personalizada válida no campo `Vetor` (botão `Usar`) e exibe alerta (`role="alert"`) para entrada inválida (ex.: vetor vazio).
- `aula-tutor-local` alterna para a aba `Tutor`, responde pedidos prontos (`Explicar este passo`, `E se a entrada dobrar?`, `Gerar um caso difícil`) e aplica caso gerado via `Usar este caso`.
- `aula-apresentacao` abre o diálogo `Modo apresentação` pelo botão `Apresentar` e fecha com `Voltar para a aula` ou `Escape`.
- `aula-progresso-persistencia` grava o progresso em `localStorage` (`laboratorio-algoritmos:progresso:v1`) e exibe o card `Continue de onde parou` ao retornar para `/`.
- `aula-em-construcao` renderiza `Esta aula está sendo construída` com links `Ver todas as trilhas` e `Voltar para <trilha>` para slugs com status `em-construcao`.
- `aula-redirect-legado` redireciona `/algoritmos/<slug>` de aulas prontas para `/aula/<slug>` e retorna 404 para slugs inexistentes ou `em-construcao`.

## How to get to it (user POV)

- Clique em `Começar do zero` na página inicial (`/`) para abrir `/aula/bubble-sort`.
- Clique em qualquer card de aula em `/`, `/trilhas` ou `/trilhas/[id]`.
- Selecione uma sugestão na busca global `Buscar algoritmo`.
- Acesse diretamente `/aula/<slug>` (pronta ou `em-construcao`) ou o redirecionamento legado `/algoritmos/<slug>`.

## Driving it with openbot_browser

Preconditions:

- O servidor local está saudável (`lab-verify.sh doctor --run-id "$RUN_ID"` retorna `DOCTOR_STATUS=HEALTHY`).
- `localStorage` está limpo para a origem (`laboratorio-algoritmos:progresso:v1` ausente).
- A aba de verificação está em `http://127.0.0.1:<PORT>/`.

- **Abrir aula pela Home.** Clique em `role: "link", name: "Começar do zero"`. A URL muda para `/aula/bubble-sort`, o heading `h1` é `Bubble Sort` e a etapa 1 (`Ideia`) está ativa com o botão `Ver funcionando`.
- **Avançar para Passo a passo.** Clique em `role: "button", name: "Ver funcionando"`. A barra lateral marca `2 Passo a passo` como `aria-current="step"`, o indicador exibe `passo 1 de <N>` e a aba `Código` mostra o pseudocódigo com uma linha ativa.
- **Controlar passos.** Clique em `role: "button", name: "Próximo passo"` duas vezes. O indicador muda para `passo 3 de <N>` e a narração abaixo do palco atualiza. Clique em `role: "button", name: "Anterior"`; o indicador volta para `passo 2 de <N>`.
- **Validar entrada inválida e válida.** Limpe o campo `role: "textbox", name: "Vetor"` e clique em `role: "button", name: "Usar"`. Um alerta `role="alert"` aparece recusando vetor vazio. Em seguida preencha `9, 2, 7, 1` em `Vetor` e clique em `Usar`; o alerta desaparece, `Exemplo` muda para `Seu exemplo` e o passo reinicia em `passo 1 de <M>`.
- **Consultar Tutor local.** Clique em `role: "button", name: "Tutor"` dentro do grupo `Painel de apoio`. Clique em `role: "button", name: "Explicar este passo"`. A região de resposta (`aria-live="polite"`) muda do texto padrão para a explicação do passo atual. Clique em `role: "button", name: "Gerar um caso difícil"` e, quando surgir `Usar este caso`, clique nele; o painel volta para a aba `Código` com o aviso `role="status"` começando por `Cenário aplicado:`.
- **Modo apresentação.** Clique em `role: "button", name: "Apresentar"`. Surge `role: "dialog", name: "Modo apresentação"`. Pressione `Escape` (`openbot_browser.press` com `key: "Escape"`); o diálogo fecha.
- **Etapas Sua vez e Custo.** Clique em `role: "button", name: "3 Sua vez"` no grupo `Etapas da aula`, escolha a primeira opção de resposta e clique em `Próxima pergunta` (ou `Ver resultado`). Depois clique em `role: "button", name: "4 Custo"`; o gráfico `Operações medidas no laboratório, por tamanho da entrada` e os casos `Melhor caso` / `Pior caso` aparecem.
- **Provar persistência em segunda visão.** Leia `localStorage.getItem("laboratorio-algoritmos:progresso:v1")` via `openbot_browser.evaluate` e confirme a entrada `"bubble-sort"` com `"etapa": 4`. Depois clique em `role: "link", name: "Início"` no cabeçalho; na Home (`/`), aparece a seção `Continue de onde parou` com heading `Continue de onde parou: Bubble Sort`, o texto `Etapa 4 de 4, Custo. Continue no seu ritmo.` e o link `Continuar aula`.
- **Estado `em-construcao` e redirect legado.** Navegue para `/aula/euler-hamilton` (`openbot_browser.navigate`): confirme o heading `h1` `Esta aula está sendo construída` e os links `Ver todas as trilhas` e `Voltar para Estrutura de grafos`. Depois navegue para `/algoritmos/bubble-sort`: confirme o redirecionamento para `/aula/bubble-sort` com `h1` `Bubble Sort`.
- **Proof.** Salve snapshots ARIA (etapa `Passo a passo`, resposta do `Tutor`, card `Continue de onde parou` na Home e página `em-construcao`), o JSON lido do `localStorage` e screenshots em `/tmp/verify-laboratorio-de-algoritmos/$RUN_ID/evidence/aula-interativa/`.

## Gotchas

- O progresso só é gravado quando o usuário muda de etapa, reproduz a animação ou conclui o quiz/aula; abrir `/aula/bubble-sort` sem avançar etapa não cria o card `Continue de onde parou`.
- Se `localStorage` já tiver progresso de uma execução anterior, `/aula/bubble-sort` abre direto na última etapa salva em vez da etapa 1 (`Ideia`). Sempre limpe `laboratorio-algoritmos:progresso:v1` no início da jornada.
- Aulas `em-construcao` (`metodo-hungaro`, `componentes-pontes`, `euler-hamilton`, `planaridade`, `representacao`) renderizam `Esta aula está sendo construída` em `/aula/<slug>` e retornam 404 em `/algoritmos/<slug>`.
- O Tutor local não usa rede nem API; perguntas livres fora do escopo recebem resposta local orientada ao passo atual.
