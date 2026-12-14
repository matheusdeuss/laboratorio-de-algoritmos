# Arena de comparação

A Arena (`/arena`) executa dois algoritmos lado a lado sobre o mesmo problema e a mesma entrada, contabiliza comparações, escritas e total de operações em tempo real, e declara o veredito ao final do duelo.

## Sub-features

- `arena-seletores` permite trocar `Problema`, `Primeiro algoritmo`, `Segundo algoritmo` e `Entrada`, impedindo que os dois lados usem o mesmo algoritmo.
- `arena-duelo-passos` avança passo a passo (`Próximo passo`), reproduz (`Iniciar duelo` / `Pausar`), reinicia (`Reiniciar`) e pula direto ao final (`Ver resultado`).
- `arena-veredito` atualiza o heading de veredito ao finalizar (`<Algoritmo> venceu com <N> operações`, `Empate`, `único que resolveu` ou `Nenhum dos dois encontrou solução`) e exibe o parágrafo de aviso `As respostas não são iguais.` abaixo do veredito quando os resultados divergem.

## How to get to it (user POV)

- Clique em `Arena` na navegação principal do cabeçalho.
- Clique em `Abrir a Arena` na seção `Mesma entrada, dois algoritmos` na página inicial (`/`).
- Clique em `Comparar na Arena` no final da etapa `Custo` de qualquer aula.
- Clique em `Abrir a Arena` na seção `Três usos em sala` em `/professores`.
- Acesse diretamente `/arena`.

## Driving it with openbot_browser

Preconditions:

- O servidor local está saudável (`lab-verify.sh doctor --run-id "$RUN_ID"` retorna `DOCTOR_STATUS=HEALTHY`).
- A aba de verificação está em `http://127.0.0.1:<PORT>/arena`.

- **Estado inicial.** Verifique o heading `h1` `Arena`, os quatro seletores (`Problema`, `Primeiro algoritmo`, `Segundo algoritmo`, `Entrada`) e o veredito inicial `Quem você acha que vence?`.
- **Avançar um passo.** Clique em `role: "button", name: "Próximo passo"`. Os indicadores dos dois lados deixam de mostrar `passo 1 de` (ou marcam `terminou` se um lado tiver 1 passo) e as narrações atualizam.
- **Concluir duelo.** Clique em `role: "button", name: "Ver resultado"`. Ambos os lados exibem `terminou`, o botão principal muda para `Duelar de novo` e o veredito sai de `Quem você acha que vence?` para o resultado numérico com operações.
- **Trocar problema e conferir reinício.** Selecione outro problema no select `Problema` (ex.: `Achar um valor` ou `Dar o troco`). Os seletores de algoritmos e entrada atualizam para o novo problema, os passos voltam para `passo 1 de` e o veredito volta para `Quem você acha que vence?`.
- **Ver resultado no segundo problema.** Clique em `role: "button", name: "Ver resultado"` novamente e confirme o novo veredito coerente com os contadores exibidos.
- **Proof.** Salve snapshot ARIA e screenshot do veredito final em `/tmp/verify-laboratorio-de-algoritmos/$RUN_ID/evidence/arena-comparacao/`.

## Gotchas

- `Segundo algoritmo` oculta o algoritmo atualmente escolhido em `Primeiro algoritmo`; ao trocar `Primeiro algoritmo` para o mesmo valor do segundo, o segundo muda automaticamente para outro módulo do problema.
- Alguns pares (por exemplo, `Troco guloso` vs `Troco mínimo` em moedas `3, 4` para alvo `6`) podem resultar em `único que resolveu` ou `As respostas não são iguais`; isso é comportamento esperado, não erro.
- Os atalhos de teclado (`Espaço`, setas, `R`) só funcionam quando o foco está dentro da área `Duelo. Espaço inicia ou pausa, setas mudam o passo, R reinicia.` e fora de `input`, `select`, `textarea`, `button` ou `a`.
