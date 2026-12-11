---
name: verify-laboratorio-de-algoritmos
description: "Drive and verify the Laboratório de Algoritmos Next.js web app like a real user: launch an isolated local instance, run the read-only doctor check, exercise mapped features in openbot_browser, capture proof artifacts, and clean up without touching evidence. Use before claiming any UI, lesson, Arena, Analysis, search, or slide-builder change works."
---

# Verify Laboratório de Algoritmos

Project-local verification skill for `laboratorio-de-algoritmos` (Next.js 16 App Router + React 19 + TypeScript).

- **Surface:** Web UI served over HTTP (`/` home, `/trilhas`, `/trilhas/[id]`, `/aula/[slug]`, `/arena`, `/analise`, `/professores`, `/embed/[slug]`, plus legacy redirect `/algoritmos/[slug]`).
- **State & Auth:** No database, no login, no external API keys. The local Tutor (`lib/aiTutorEngine.ts`) is rule-based and offline. The only persistent user state is browser `localStorage` under key `laboratorio-algoritmos:progresso:v1`.
- **Isolation:** Two Next.js instances sharing the same working tree share `.next/` and will corrupt each other's build cache. Use a dedicated free port (the helper picks one or verifies the port you pass is free) and never run concurrent `dev`/`build` runs in the same checkout. For parallel runs, create a separate `git worktree`.

## Launch

Run the helper from the repository root. Pick a `RUN_ID` so state, logs, and evidence stay scoped to this run:

```bash
RUN_ID="run-$(date +%Y%m%d-%H%M%S)"
.agents/skills/verify-laboratorio-de-algoritmos/scripts/lab-verify.sh start \
  --run-id "$RUN_ID" \
  --mode dev \
  --port 3410
```

Options:
- `--run-id <ID>`: optional (auto-generated if omitted). Must match `^[A-Za-z0-9][A-Za-z0-9._-]*$` with no `/` or `..`.
- `--mode dev` (default): starts `npx next dev -H 127.0.0.1 -p <PORT>` directly without `bash -c` (runs `npm ci` first if `node_modules/` is missing).
- `--mode prod`: runs `npm run build` and starts `npx next start -H 127.0.0.1 -p <PORT>` directly without `bash -c` (use when verifying production bundle or static routes).
- `--port <PORT>`: optional integer between `1024` and `65535`. If omitted, the helper selects a free local port on `127.0.0.1`. If the requested port is invalid or already in use, `start` refuses to run rather than driving an unknown instance.

**Readiness:** `start` does not stop at an open TCP port. It waits until `GET /`, `GET /trilhas`, and `GET /aula/bubble-sort` all return HTTP `200`, the home HTML contains `Laboratório de Algoritmos` and `Entenda algoritmos vendo cada passo.`, and no Next.js error/fallback markers appear. It records `RUN_ID`, `PID`, `PGID`, `ISOLATED_PGID`, `PORT`, `URL`, `MODE`, `GIT_SHA`, `REPO_ROOT`, `LOG_FILE`, and `EVIDENCE_DIR` in `/tmp/verify-laboratorio-de-algoritmos/<RUN_ID>/state.env` (parsed as literal `KEY=VALUE` lines without `source` or `eval`).

> **Environment note:** Ensure `node` and `npm` (Node 20+) are on `PATH` before invoking the helper. Never alter app files to work around environment paths.

## Doctor

Run the read-only health check before driving any feature, and whenever anything looks off:

```bash
.agents/skills/verify-laboratorio-de-algoritmos/scripts/lab-verify.sh doctor --run-id "$RUN_ID"
```

`doctor` verifies all of the following without mutating app state:
1. `/tmp/verify-laboratorio-de-algoritmos/<RUN_ID>/state.env` exists (read via safe key allowlist, never `source`/`eval`) and the recorded `PID` is alive.
2. The recorded `PORT` is provably owned by the server process tree started by this run (`ss` or `lsof` listener PID matches the run's `PID`/descendants or isolated `PGID`). If ownership cannot be proven or another process owns the port, `doctor` fails.
3. Current `git rev-parse HEAD` matches the `GIT_SHA` captured at launch.
4. Core routes (`/`, `/trilhas`, `/trilhas/sorting`, `/aula/bubble-sort`, `/arena`, `/analise`, `/professores`, `/embed/bubble-sort`) each return HTTP `200` with expected route content and no Next.js error/fallback markers (`__next_error__`, `NEXT_HTTP_ERROR_FALLBACK`, `NEXT_NOT_FOUND`, `Application error`, `data-nextjs-dialog`, `Internal Server Error`).

If `doctor` fails, inspect the server log printed in its output, run `cleanup`, and fix the cause before driving the browser.

## Drive

Drive the live app through `openbot_browser` (or any ARIA-capable Playwright/CDP harness using the same roles and accessible names). Prefer ARIA roles and accessible names over CSS selectors or pixel coordinates.

Standard browser lifecycle for a run:
1. Open a dedicated tab at the `URL` reported by `start`:
   - `openbot_browser.open` with `url: "http://127.0.0.1:<PORT>/"`
2. Clear prior browser progress for this origin before starting a clean journey:
   - `openbot_browser.evaluate`: `localStorage.removeItem("laboratorio-algoritmos:progresso:v1")`
3. Follow the exact recipe in [`features/README.md`](features/README.md) and the target feature file under `features/`.
4. Use `openbot_browser.snapshot` and `openbot_browser.wait_for` after every navigation or state transition; do not use blind sleeps.
5. Close the verification tab with `openbot_browser.close_tab` during cleanup.

## Evidence

Store all proof artifacts outside the git repository, inside the run's evidence directory:

```text
/tmp/verify-laboratorio-de-algoritmos/<RUN_ID>/evidence/<feature-id>/
```

Proof standards:
- **Real user path only:** interact through visible controls, keyboard shortcuts, and links. Never call internal React setters or write `localStorage` directly to fake progress.
- **Action + resulting state:** capture both the action performed (e.g., command/script log or before-state) and the observable result (ARIA snapshot text + PNG screenshot via `openbot_browser.screenshot` with `save: true`, copied into the feature's evidence folder).
- **Side effects verified:** when a feature persists progress (`localStorage` key `laboratorio-algoritmos:progresso:v1`), verify both the stored value and a second user-facing view (`Continue de onde parou` on `/`).
- **Doctor output saved:** save `doctor` output to `/tmp/verify-laboratorio-de-algoritmos/<RUN_ID>/evidence/doctor.txt`.
- **Honest skip reporting:** if a feature or entry point was not exercised, list it explicitly as unverified with the reason. Never claim coverage of an unrun entry point.

## Cleanup

Always run cleanup at the end of a run — including after failed attempts — so no Next.js server or browser tab is stranded:

```bash
.agents/skills/verify-laboratorio-de-algoritmos/scripts/lab-verify.sh cleanup --run-id "$RUN_ID"
.agents/skills/verify-laboratorio-de-algoritmos/scripts/lab-verify.sh check-evidence --run-id "$RUN_ID"
```

Cleanup rules:
- Kills **only** the isolated process group (`ISOLATED_PGID=1` created via `setsid`, never the caller's or script's PGID) or, when `setsid` is unavailable, only the descendant PID tree of the recorded `PID`. Never kills by process name (`pkill next`, `killall node`).
- Removes `state.env` and temporary scratch files.
- **Never** removes `/tmp/verify-laboratorio-de-algoritmos/<RUN_ID>/evidence/`.
- Close the verification browser tab with `openbot_browser.close_tab`.
- Run `check-evidence` after `cleanup` to prove the evidence directory survived teardown and is non-empty.

## Helpers

Executable helper shipped with this skill:
`.agents/skills/verify-laboratorio-de-algoritmos/scripts/lab-verify.sh`

Invocations:
- `lab-verify.sh start [--run-id ID] [--mode dev|prod] [--port PORT]` — launches an isolated Next.js server on `127.0.0.1`, verifies HTTP 200 + app identity on key routes, writes `state.env`, and prints `RUN_ID`, `URL`, `LOG_FILE`, and `EVIDENCE_DIR`.
- `lab-verify.sh doctor --run-id ID` — read-only health check (PID alive, port ownership, git SHA match, core routes HTTP 200).
- `lab-verify.sh cleanup --run-id ID` — terminates only this run's process group and cleans scratch state while preserving `evidence/`.
- `lab-verify.sh check-evidence --run-id ID` — exits `0` only if `evidence/` exists and contains at least one file; prints the file list.

## Feature Map

Read [`features/README.md`](features/README.md) first, then follow the matching feature recipe:

- [`features/busca-e-trilhas.md`](features/busca-e-trilhas.md) — global top search (`Buscar algoritmo`, `/` shortcut, keyboard navigation, empty state), `/trilhas` catalog filters, and `/trilhas/[id]` track detail with growth chart.
- [`features/aula-interativa.md`](features/aula-interativa.md) — 4-step lesson flow (`/aula/[slug]`), step controls, custom input validation, local Tutor, presentation mode, `localStorage` progress continuity on `/`, `em-construcao` state, and legacy `/algoritmos/[slug]` redirect.
- [`features/arena-comparacao.md`](features/arena-comparacao.md) — `/arena` head-to-head algorithm duel, problem/algorithm/preset selectors, operation counters, and verdict.
- [`features/analise-custo.md`](features/analise-custo.md) — `/analise` loop counter, growth-class comparison slider, and recurrence solver.
- [`features/slides-professores.md`](features/slides-professores.md) — `/professores` interactive slide builder, 4 export modes, and fullscreen `/embed/[slug]` player.
