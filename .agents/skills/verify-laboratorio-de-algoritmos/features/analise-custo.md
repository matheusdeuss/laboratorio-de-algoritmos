# Análise de custo e recorrências

A página de Análise (`/analise`) oferece três laboratórios interativos independentes: contagem exata de execuções de laços, comparação visual de classes de crescimento assintótico e resolução passo a passo de recorrências de divisão e diminuição.

## Sub-features

- `analise-lacos` alterna o tipo de laço (`Tipo de laço`) e o slider `Tamanho da entrada: n =`, recalculando execuções, fórmula, classe e razão ao dobrar `n`.
- `analise-crescimento` ajusta o slider `n =` em `Quem cresce mais rápido?` e recalcula operações e tempos estimados de cada classe.
- `analise-recorrencia-dividir` aplica exemplos prontos (`Busca Binária`, `Merge Sort`, `MaxMin recursivo`, `Strassen`) ou parâmetros `a`, `b`, `c`, `k` e exibe os passos e a `Resposta:`.
- `analise-recorrencia-diminuir` alterna para `Diminuir o problema`, aplica exemplos (`Fatorial`, `Quick Sort, pior caso`, `Torre de Hanói`) e atualiza os passos e a `Resposta:`.

## How to get to it (user POV)

- Clique em `Análise` na navegação principal do cabeçalho.
- Clique em `Análise de custo` no card da disciplina `Projeto e Análise de Algoritmos` na página inicial (`/`).
- Acesse diretamente `/analise`.

## Driving it with openbot_browser

Preconditions:

- O servidor local está saudável (`lab-verify.sh doctor --run-id "$RUN_ID"` retorna `DOCTOR_STATUS=HEALTHY`).
- A aba de verificação está em `http://127.0.0.1:<PORT>/analise`.

- **Contagem de laços.** Na seção `Quantas vezes o laço roda?`, clique em um botão diferente dentro do grupo `Tipo de laço` (`Um laço`, `Dois laços`, `Triângulo`, `Divide por 2` ou `Laço com divisão`) que não esteja com `aria-pressed="true"`. Confira que `aria-pressed` muda para `true`, o código destacado muda e o texto `execuções da linha destacada` e `Fórmula:` atualizam.
- **Comparação de classes de crescimento.** Na seção `Quem cresce mais rápido?`, altere o slider `n =` (ex.: para `32`). Confira que os números de operações e os tempos estimados exibidos ao lado das classes atualizam.
- **Recorrência de divisão.** Na seção `Resolva uma recorrência`, verifique que `Dividir o problema` está ativo e clique no exemplo `role: "button", name: "Busca Binária"`. Os selects `Chamadas (a)` e `Expoente de n` mudam para `1` e `0` e o texto `Resposta:` atualiza para `Θ(log n)`.
- **Recorrência de diminuição.** Clique em `role: "button", name: "Diminuir o problema"` no grupo `Tipo de recorrência`. Os exemplos mudam para `Fatorial`, `Quick Sort, pior caso` e `Torre de Hanói`. Clique em `role: "button", name: "Torre de Hanói"` e confirme que a lista de passos e `Resposta:` mostram crescimento exponencial (`Θ(2ⁿ)`).
- **Proof.** Capture snapshot ARIA e screenshot da seção de recorrência resolvida em `/tmp/verify-laboratorio-de-algoritmos/$RUN_ID/evidence/analise-custo/`.

## Gotchas

- Existem dois sliders (`input[type="range"]`) na página: o primeiro dentro de `Quantas vezes o laço roda?` (rótulo `Tamanho da entrada: n = <N>`) e o segundo dentro de `Quem cresce mais rápido?` (rótulo `n = <M>`). Identifique pelo rótulo completo para não mover o slider errado.
- Os botões de exemplo de recorrência mudam completamente conforme o modo selecionado (`Dividir o problema` vs `Diminuir o problema`).
