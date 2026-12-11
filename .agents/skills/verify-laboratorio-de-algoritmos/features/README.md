# Laboratório de Algoritmos verification map

This directory is the maintained source for verifying the user-facing behavior of Laboratório de Algoritmos. Read this index before driving the app, then follow the matching feature file as the recipe.

## Baseline preconditions

- Launch an isolated local server with `.agents/skills/verify-laboratorio-de-algoritmos/scripts/lab-verify.sh start --run-id "$RUN_ID" --mode dev --port 3410` (or `--mode prod` when checking production builds).
- Run `.agents/skills/verify-laboratorio-de-algoritmos/scripts/lab-verify.sh doctor --run-id "$RUN_ID"` and require `DOCTOR_STATUS=HEALTHY`.
- Save the doctor output to `/tmp/verify-laboratorio-de-algoritmos/$RUN_ID/evidence/doctor.txt`.
- Open a dedicated `openbot_browser` tab pointing to the `URL` printed by `start`.
- Clear browser progress on that origin (`localStorage.removeItem("laboratorio-algoritmos:progresso:v1")`) before starting a clean journey.
- Never drive an instance that was not started by this verification run.

## Driving conventions

- Start every recipe from the baseline state unless its preconditions say otherwise.
- Prefer ARIA roles and accessible names over CSS selectors or DOM positions.
- Keep quoted accessible names exact (all UI strings are in Portuguese `pt-BR`).
- Use `openbot_browser` actions (`open`, `navigate`, `snapshot`, `click`, `type`, `select_option`, `press`, `wait_for`, `evaluate`, `screenshot`, `run_script`, `close_tab`).
- After every navigation or UI mutation, wait for the expected visible text or ARIA state rather than sleeping.
- Close the verification tab and run `lab-verify.sh cleanup --run-id "$RUN_ID"` after the run (including failed runs). Never remove proof artifacts during cleanup.

## Proof and skip reporting

- Capture the user action and the resulting state, not only the final screen.
- UI proof includes an ARIA snapshot saved as text and a screenshot (`openbot_browser.screenshot` with `save: true`, copied to `/tmp/verify-laboratorio-de-algoritmos/$RUN_ID/evidence/<feature>/`) with the app identity visible.
- Persistence proof (`localStorage`) includes both the stored key (`laboratorio-algoritmos:progresso:v1`) and a second user-facing view (`Continue de onde parou` on `/`).
- Record the feature ID and entry point used with every artifact.
- Report any unreachable path with the attempted action and the unmet precondition.
- Do not report a skipped entry point or feature as verified through a different path.

## Feature entry contract

Each feature file starts with an H1 title and one paragraph describing the user-visible behavior. It then uses exactly four H2 sections in this order:

1. `Sub-features` lists short IDs with one line for each behavior.
2. `How to get to it (user POV)` lists every user entry point.
3. `Driving it with openbot_browser` starts with `Preconditions:` and uses labeled bullets pairing each user action with an exact harness command and observable result.
4. `Gotchas` lists traps that can waste or invalidate a verification run.

Keep implementation details out of the map. Name only user paths, stable handles, required state, actions, and observable proof.

## Features

- [Busca global e catálogo de trilhas](busca-e-trilhas.md) covers top-bar combobox search, `/` shortcut, keyboard selection, empty states, `/trilhas` filters, and `/trilhas/[id]` track detail.
- [Aula interativa em quatro etapas](aula-interativa.md) covers `/aula/[slug]` stages (`Ideia`, `Passo a passo`, `Sua vez`, `Custo`), custom input validation, local Tutor, presentation mode, progress continuity on `/`, `em-construcao` pages, and `/algoritmos/[slug]` legacy redirect.
- [Arena de comparação](arena-comparacao.md) covers `/arena` problem/algorithm/preset selection, step controls, operation meters, and verdict display.
- [Análise de custo e recorrências](analise-custo.md) covers `/analise` loop counting, growth-class slider, and recurrence solver.
- [Montador de slides e embed](slides-professores.md) covers `/professores` slide configuration, all 4 export modes, and fullscreen `/embed/[slug]` playback.
