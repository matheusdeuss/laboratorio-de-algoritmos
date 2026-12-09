#!/usr/bin/env bash
set -euo pipefail

STATE_ROOT="${LAB_VERIFY_STATE_ROOT:-/tmp/verify-laboratorio-de-algoritmos}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../../../.." && pwd)"

usage() {
  cat <<'EOF'
Usage:
  lab-verify.sh start [--run-id ID] [--mode dev|prod] [--port PORT]
  lab-verify.sh doctor --run-id ID
  lab-verify.sh cleanup --run-id ID
  lab-verify.sh check-evidence --run-id ID
EOF
}

die() {
  echo "ERROR: $*" >&2
  exit 1
}

require_cmd() {
  command -v "$1" >/dev/null 2>&1 || die "Required command not found on PATH: $1"
}

port_in_use() {
  local port="$1"
  if command -v ss >/dev/null 2>&1; then
    ss -ltn "sport = :$port" 2>/dev/null | tail -n +2 | grep -q .
    return $?
  fi
  if command -v lsof >/dev/null 2>&1; then
    lsof -nP -iTCP:"$port" -sTCP:LISTEN >/dev/null 2>&1
    return $?
  fi
  curl -fsS --max-time 1 "http://127.0.0.1:${port}/" >/dev/null 2>&1
}

pick_free_port() {
  local p
  for p in $(seq 3410 3499); do
    if ! port_in_use "$p"; then
      echo "$p"
      return 0
    fi
  done
  die "No free port found in 3410-3499"
}

wait_for_ready() {
  local url="$1"
  local pid="$2"
  local timeout_sec="$3"
  local elapsed=0

  while (( elapsed < timeout_sec )); do
    if ! kill -0 "$pid" 2>/dev/null; then
      return 1
    fi
    local home_html
    if home_html="$(curl -fsS --max-time 2 "${url}/" 2>/dev/null)"; then
      if grep -q "Laboratório de Algoritmos" <<<"$home_html" && \
         grep -q "Entenda algoritmos vendo cada passo." <<<"$home_html"; then
        if curl -fsS --max-time 3 "${url}/trilhas" >/dev/null 2>&1 && \
           curl -fsS --max-time 3 "${url}/aula/bubble-sort" >/dev/null 2>&1; then
          return 0
        fi
      fi
    fi
    sleep 1
    elapsed=$((elapsed + 1))
  done
  return 1
}

cmd_start() {
  local run_id="${LAB_VERIFY_RUN_ID:-run-$(date +%Y%m%d-%H%M%S)-$$}"
  local mode="${LAB_VERIFY_MODE:-dev}"
  local port="${LAB_VERIFY_PORT:-}"

  while [[ $# -gt 0 ]]; do
    case "$1" in
      --run-id) run_id="$2"; shift 2 ;;
      --mode) mode="$2"; shift 2 ;;
      --port) port="$2"; shift 2 ;;
      *) die "Unknown flag for start: $1" ;;
    esac
  done

  [[ "$mode" == "dev" || "$mode" == "prod" ]] || die "--mode must be dev or prod"
  require_cmd node
  require_cmd npm
  require_cmd npx
  require_cmd curl
  require_cmd git

  if [[ -n "$port" ]]; then
    if port_in_use "$port"; then
      die "Port $port is already in use. Pick a free port or omit --port."
    fi
  else
    port="$(pick_free_port)"
  fi

  local run_dir="${STATE_ROOT}/${run_id}"
  local evidence_dir="${run_dir}/evidence"
  local state_file="${run_dir}/state.env"
  local log_file="${run_dir}/server.log"

  [[ ! -f "$state_file" ]] || die "Run $run_id already has an active state file: $state_file"
  mkdir -p "$run_dir" "$evidence_dir"

  cd "$REPO_ROOT"
  if [[ ! -d node_modules ]]; then
    echo "Installing dependencies with npm ci..." >&2
    npm ci >>"$log_file" 2>&1
  fi

  if [[ "$mode" == "prod" ]]; then
    echo "Building production bundle..." >&2
    npm run build >>"$log_file" 2>&1
  fi

  local git_sha
  git_sha="$(git rev-parse HEAD)"
  local url="http://127.0.0.1:${port}"

  local start_cmd
  if [[ "$mode" == "prod" ]]; then
    start_cmd="exec npx next start -H 127.0.0.1 -p ${port}"
  else
    start_cmd="exec npx next dev -H 127.0.0.1 -p ${port}"
  fi

  local pid pgid
  if command -v setsid >/dev/null 2>&1; then
    setsid bash -c "$start_cmd" </dev/null >>"$log_file" 2>&1 &
    pid=$!
    pgid="$pid"
  else
    bash -c "$start_cmd" </dev/null >>"$log_file" 2>&1 &
    pid=$!
    pgid="$(ps -o pgid= -p "$pid" 2>/dev/null | tr -d ' ' || echo "$pid")"
  fi

  cat >"$state_file" <<EOF
RUN_ID=${run_id}
PID=${pid}
PGID=${pgid}
PORT=${port}
URL=${url}
MODE=${mode}
GIT_SHA=${git_sha}
REPO_ROOT=${REPO_ROOT}
LOG_FILE=${log_file}
EVIDENCE_DIR=${evidence_dir}
EOF

  if ! wait_for_ready "$url" "$pid" 60; then
    echo "Server failed to become ready within 60s. Last 40 lines of log:" >&2
    tail -n 40 "$log_file" >&2 || true
    cmd_cleanup --run-id "$run_id" >&2 || true
    die "Launch failed for run $run_id"
  fi

  echo "RUN_ID=${run_id}"
  echo "URL=${url}"
  echo "PID=${pid}"
  echo "MODE=${mode}"
  echo "GIT_SHA=${git_sha}"
  echo "LOG_FILE=${log_file}"
  echo "EVIDENCE_DIR=${evidence_dir}"
}

load_state() {
  local run_id="$1"
  local state_file="${STATE_ROOT}/${run_id}/state.env"
  [[ -f "$state_file" ]] || die "No state file for run-id '${run_id}' (${state_file})"
  # shellcheck disable=SC1090
  source "$state_file"
}

cmd_doctor() {
  local run_id=""
  while [[ $# -gt 0 ]]; do
    case "$1" in
      --run-id) run_id="$2"; shift 2 ;;
      *) die "Unknown flag for doctor: $1" ;;
    esac
  done
  [[ -n "$run_id" ]] || die "doctor requires --run-id ID"

  require_cmd curl
  require_cmd git
  load_state "$run_id"

  local ok=1

  if kill -0 "$PID" 2>/dev/null; then
    echo "[OK] Process alive: PID=${PID} PGID=${PGID}"
  else
    echo "[FAIL] Recorded PID=${PID} is not running" >&2
    ok=0
  fi

  if command -v ss >/dev/null 2>&1; then
    local ss_out
    ss_out="$(ss -ltnp "sport = :$PORT" 2>/dev/null | tail -n +2 || true)"
    if [[ -n "$ss_out" ]]; then
      local listen_pid
      listen_pid="$(grep -oE 'pid=[0-9]+' <<<"$ss_out" | head -n 1 | cut -d= -f2 || true)"
      if [[ -n "$listen_pid" ]]; then
        local listen_pgid
        listen_pgid="$(ps -o pgid= -p "$listen_pid" 2>/dev/null | tr -d ' ' || true)"
        if [[ -n "$listen_pgid" && "$listen_pgid" == "$PGID" ]]; then
          echo "[OK] Port ${PORT} is owned by this run (listener PID=${listen_pid}, PGID=${listen_pgid})"
        else
          echo "[FAIL] Port ${PORT} listener PID=${listen_pid} (PGID=${listen_pgid:-unknown}) does not match run PGID=${PGID}" >&2
          ok=0
        fi
      else
        echo "[OK] Port ${PORT} is listening"
      fi
    else
      echo "[FAIL] No process listening on port ${PORT}" >&2
      ok=0
    fi
  elif command -v lsof >/dev/null 2>&1; then
    local listen_pids
    listen_pids="$(lsof -nP -t -iTCP:"$PORT" -sTCP:LISTEN 2>/dev/null || true)"
    if [[ -n "$listen_pids" ]]; then
      echo "[OK] Port ${PORT} is listening (listener PID(s): $(echo "$listen_pids" | tr '\n' ' '))"
    else
      echo "[FAIL] No process listening on port ${PORT}" >&2
      ok=0
    fi
  fi

  local current_sha
  current_sha="$(git -C "$REPO_ROOT" rev-parse HEAD)"
  if [[ "$current_sha" == "$GIT_SHA" ]]; then
    echo "[OK] Git SHA matches launch: ${GIT_SHA}"
  else
    echo "[FAIL] Git SHA drift: launched ${GIT_SHA}, current ${current_sha}" >&2
    ok=0
  fi

  local routes=("/" "/trilhas" "/aula/bubble-sort" "/arena" "/analise" "/professores" "/embed/bubble-sort")
  local route code body
  for route in "${routes[@]}"; do
    body="$(mktemp)"
    code="$(curl -sS --max-time 5 -o "$body" -w "%{http_code}" "${URL}${route}" 2>/dev/null || echo "000")"
    if [[ "$code" == "200" ]]; then
      if [[ "$route" == "/" ]] && ! grep -q "Laboratório de Algoritmos" "$body"; then
        echo "[FAIL] GET / returned 200 but missing app identity" >&2
        ok=0
      elif grep -q "__next_error__" "$body"; then
        echo "[FAIL] GET ${route} rendered Next.js error boundary" >&2
        ok=0
      else
        echo "[OK] GET ${route} -> 200"
      fi
    else
      echo "[FAIL] GET ${route} -> ${code}" >&2
      ok=0
    fi
    rm -f "$body"
  done

  echo "URL=${URL}"
  echo "MODE=${MODE}"
  echo "EVIDENCE_DIR=${EVIDENCE_DIR}"
  echo "LOG_FILE=${LOG_FILE}"

  if [[ "$ok" -ne 1 ]]; then
    die "Doctor check failed for run ${run_id}"
  fi
  echo "DOCTOR_STATUS=HEALTHY"
}

cmd_cleanup() {
  local run_id=""
  while [[ $# -gt 0 ]]; do
    case "$1" in
      --run-id) run_id="$2"; shift 2 ;;
      *) die "Unknown flag for cleanup: $1" ;;
    esac
  done
  [[ -n "$run_id" ]] || die "cleanup requires --run-id ID"

  local run_dir="${STATE_ROOT}/${run_id}"
  local state_file="${run_dir}/state.env"
  if [[ ! -f "$state_file" ]]; then
    echo "No active state file for ${run_id}; nothing to stop."
    return 0
  fi

  # shellcheck disable=SC1090
  source "$state_file"

  if [[ -n "${PGID:-}" ]] && kill -0 "-${PGID}" 2>/dev/null; then
    kill -TERM "-${PGID}" 2>/dev/null || true
    for _ in $(seq 1 10); do
      kill -0 "-${PGID}" 2>/dev/null || break
      sleep 0.5
    done
    if kill -0 "-${PGID}" 2>/dev/null; then
      kill -KILL "-${PGID}" 2>/dev/null || true
    fi
  elif [[ -n "${PID:-}" ]] && kill -0 "${PID}" 2>/dev/null; then
    kill -TERM "${PID}" 2>/dev/null || true
    sleep 1
    kill -0 "${PID}" 2>/dev/null && kill -KILL "${PID}" 2>/dev/null || true
  fi

  rm -f "$state_file"
  echo "Stopped run ${run_id} (PID=${PID:-unknown}, PORT=${PORT:-unknown})."
  echo "Evidence preserved at: ${EVIDENCE_DIR:-${run_dir}/evidence}"
}

cmd_check_evidence() {
  local run_id=""
  while [[ $# -gt 0 ]]; do
    case "$1" in
      --run-id) run_id="$2"; shift 2 ;;
      *) die "Unknown flag for check-evidence: $1" ;;
    esac
  done
  [[ -n "$run_id" ]] || die "check-evidence requires --run-id ID"

  local evidence_dir="${STATE_ROOT}/${run_id}/evidence"
  [[ -d "$evidence_dir" ]] || die "Evidence directory missing: ${evidence_dir}"

  local files
  files="$(find "$evidence_dir" -type f | sort)"
  [[ -n "$files" ]] || die "Evidence directory is empty: ${evidence_dir}"

  echo "Evidence verified at ${evidence_dir}:"
  echo "$files"
}

main() {
  local sub="${1:-}"
  shift || true
  case "$sub" in
    start) cmd_start "$@" ;;
    doctor) cmd_doctor "$@" ;;
    cleanup) cmd_cleanup "$@" ;;
    check-evidence) cmd_check_evidence "$@" ;;
    -h|--help|"") usage; exit 0 ;;
    *) die "Unknown subcommand: $sub" ;;
  esac
}

main "$@"
