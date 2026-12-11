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

validate_run_id() {
  local run_id="$1"
  [[ -n "$run_id" ]] || die "Invalid --run-id: value cannot be empty."
  (( ${#run_id} <= 128 )) || die "Invalid --run-id: exceeds 128 characters."
  if [[ "$run_id" == *"/"* || "$run_id" == *".."* ]]; then
    die "Invalid --run-id '${run_id}': path separators and '..' are forbidden."
  fi
  if [[ ! "$run_id" =~ ^[A-Za-z0-9][A-Za-z0-9._-]*$ ]]; then
    die "Invalid --run-id '${run_id}': must match ^[A-Za-z0-9][A-Za-z0-9._-]*$."
  fi
}

validate_port() {
  local port="$1"
  if [[ ! "$port" =~ ^[1-9][0-9]*$ ]]; then
    die "Invalid --port '${port}': must be an integer between 1024 and 65535."
  fi
  local port_num=$((10#$port))
  if (( port_num < 1024 || port_num > 65535 )); then
    die "Invalid --port '${port}': must be between 1024 and 65535."
  fi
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

get_listener_pids() {
  local port="$1"
  local pids=""
  if command -v ss >/dev/null 2>&1; then
    local ss_out
    ss_out="$(ss -ltnp "sport = :$port" 2>/dev/null | tail -n +2 || true)"
    if [[ -n "$ss_out" ]]; then
      pids="$(grep -oE 'pid=[0-9]+' <<<"$ss_out" | cut -d= -f2 | sort -u || true)"
    fi
  fi
  if [[ -z "$pids" ]] && command -v lsof >/dev/null 2>&1; then
    pids="$(lsof -nP -t -iTCP:"$port" -sTCP:LISTEN 2>/dev/null | sort -u || true)"
  fi
  echo "$pids"
}

pid_is_descendant_of() {
  local candidate="$1"
  local ancestor="$2"
  [[ "$candidate" =~ ^[0-9]+$ && "$ancestor" =~ ^[0-9]+$ ]] || return 1
  if [[ "$candidate" == "$ancestor" ]]; then
    return 0
  fi
  local current="$candidate"
  local hops=0
  while (( hops < 32 )); do
    local ppid
    ppid="$(ps -o ppid= -p "$current" 2>/dev/null | tr -d ' ' || true)"
    if [[ -z "$ppid" || ! "$ppid" =~ ^[0-9]+$ || "$ppid" == "0" || "$ppid" == "$current" ]]; then
      return 1
    fi
    if [[ "$ppid" == "$ancestor" ]]; then
      return 0
    fi
    current="$ppid"
    hops=$((hops + 1))
  done
  return 1
}

pid_belongs_to_run() {
  local candidate="$1"
  local run_pid="$2"
  local run_pgid="$3"
  local isolated_pgid="$4"

  if pid_is_descendant_of "$candidate" "$run_pid"; then
    return 0
  fi

  if [[ "$isolated_pgid" == "1" && -n "$run_pgid" && "$run_pgid" =~ ^[0-9]+$ ]]; then
    local cand_pgid
    cand_pgid="$(ps -o pgid= -p "$candidate" 2>/dev/null | tr -d ' ' || true)"
    if [[ -n "$cand_pgid" && "$cand_pgid" == "$run_pgid" ]]; then
      return 0
    fi
  fi

  return 1
}

collect_descendants() {
  local root_pid="$1"
  local children child
  children="$(ps -eo pid=,ppid= 2>/dev/null | awk -v p="$root_pid" '$2 == p { print $1 }' || true)"
  for child in $children; do
    collect_descendants "$child"
    echo "$child"
  done
}

body_has_next_error() {
  local body_file="$1"
  [[ -s "$body_file" ]] || return 0
  grep -qE '__next_error__|NEXT_HTTP_ERROR_FALLBACK|NEXT_NOT_FOUND|Application error: a (client|server)-side exception|data-nextjs-dialog|Internal Server Error' "$body_file"
}

check_route_content() {
  local route="$1"
  local body_file="$2"

  if [[ ! -s "$body_file" ]]; then
    echo "empty response body"
    return 1
  fi

  if body_has_next_error "$body_file"; then
    echo "Next.js error/fallback marker detected"
    return 1
  fi

  case "$route" in
    "/")
      grep -q "Laboratório de Algoritmos" "$body_file" && grep -q "Entenda algoritmos vendo cada passo." "$body_file" || {
        echo "missing home identity"
        return 1
      }
      ;;
    "/trilhas")
      grep -q "Trilhas" "$body_file" || {
        echo "missing /trilhas content"
        return 1
      }
      ;;
    "/trilhas/sorting")
      grep -q "Ordenação" "$body_file" || {
        echo "missing /trilhas/sorting content"
        return 1
      }
      ;;
    "/aula/bubble-sort")
      grep -q "Bubble Sort" "$body_file" || {
        echo "missing /aula/bubble-sort content"
        return 1
      }
      ;;
    "/arena")
      grep -q "Arena" "$body_file" || {
        echo "missing /arena content"
        return 1
      }
      ;;
    "/analise")
      grep -q "Análise" "$body_file" || {
        echo "missing /analise content"
        return 1
      }
      ;;
    "/professores")
      grep -q "Monte um slide interativo" "$body_file" || {
        echo "missing /professores content"
        return 1
      }
      ;;
    "/embed/bubble-sort")
      grep -q "Bubble Sort" "$body_file" || {
        echo "missing /embed/bubble-sort content"
        return 1
      }
      ;;
  esac

  return 0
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
    local home_file
    home_file="$(mktemp)"
    local home_code
    home_code="$(curl -sS --max-time 2 -o "$home_file" -w "%{http_code}" "${url}/" 2>/dev/null || echo "000")"
    if [[ "$home_code" == "200" ]] && check_route_content "/" "$home_file" >/dev/null 2>&1; then
      if curl -fsS --max-time 3 "${url}/trilhas" >/dev/null 2>&1 && \
         curl -fsS --max-time 3 "${url}/aula/bubble-sort" >/dev/null 2>&1; then
        rm -f "$home_file"
        return 0
      fi
    fi
    rm -f "$home_file"
    sleep 1
    elapsed=$((elapsed + 1))
  done
  return 1
}

load_state() {
  local run_id="$1"
  validate_run_id "$run_id"

  local state_file="${STATE_ROOT}/${run_id}/state.env"
  [[ -f "$state_file" ]] || die "No state file for run-id '${run_id}' (${state_file})"
  [[ ! -L "$state_file" ]] || die "Refusing to read symlinked state file: ${state_file}"

  RUN_ID=""
  PID=""
  PGID=""
  ISOLATED_PGID="0"
  PORT=""
  URL=""
  MODE=""
  GIT_SHA=""
  STATE_REPO_ROOT=""
  LOG_FILE=""
  EVIDENCE_DIR=""

  local line key val
  while IFS= read -r line || [[ -n "$line" ]]; do
    line="${line%$'\r'}"
    [[ -n "$line" && "$line" != \#* ]] || continue
    [[ "$line" == *"="* ]] || die "Malformed line in state file: ${state_file}"
    key="${line%%=*}"
    val="${line#*=}"
    case "$key" in
      RUN_ID) RUN_ID="$val" ;;
      PID) PID="$val" ;;
      PGID) PGID="$val" ;;
      ISOLATED_PGID) ISOLATED_PGID="$val" ;;
      PORT) PORT="$val" ;;
      URL) URL="$val" ;;
      MODE) MODE="$val" ;;
      GIT_SHA) GIT_SHA="$val" ;;
      REPO_ROOT) STATE_REPO_ROOT="$val" ;;
      LOG_FILE) LOG_FILE="$val" ;;
      EVIDENCE_DIR) EVIDENCE_DIR="$val" ;;
      *) die "Disallowed key '${key}' in state file: ${state_file}" ;;
    esac
  done <"$state_file"

  if [[ -n "$RUN_ID" && "$RUN_ID" != "$run_id" ]]; then
    die "State file RUN_ID mismatch for '${run_id}'."
  fi
  if [[ -n "$PID" && ! "$PID" =~ ^[0-9]+$ ]]; then
    die "Invalid PID in state file."
  fi
  if [[ -n "$PGID" && ! "$PGID" =~ ^[0-9]+$ ]]; then
    die "Invalid PGID in state file."
  fi
  if [[ -n "$PORT" ]]; then
    validate_port "$PORT"
  fi
  if [[ -n "$STATE_REPO_ROOT" ]]; then
    REPO_ROOT="$STATE_REPO_ROOT"
  fi
}

cmd_start() {
  local run_id="${LAB_VERIFY_RUN_ID:-run-$(date +%Y%m%d-%H%M%S)-$$}"
  local mode="${LAB_VERIFY_MODE:-dev}"
  local port="${LAB_VERIFY_PORT:-}"

  while [[ $# -gt 0 ]]; do
    case "$1" in
      --run-id)
        [[ $# -ge 2 ]] || die "Missing value for --run-id"
        run_id="$2"
        shift 2
        ;;
      --mode)
        [[ $# -ge 2 ]] || die "Missing value for --mode"
        mode="$2"
        shift 2
        ;;
      --port)
        [[ $# -ge 2 ]] || die "Missing value for --port"
        port="$2"
        shift 2
        ;;
      *) die "Unknown flag for start: $1" ;;
    esac
  done

  validate_run_id "$run_id"
  [[ "$mode" == "dev" || "$mode" == "prod" ]] || die "--mode must be dev or prod"
  if [[ -n "$port" ]]; then
    validate_port "$port"
  fi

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
  local next_subcmd="dev"
  if [[ "$mode" == "prod" ]]; then
    next_subcmd="start"
  fi

  local pid pgid isolated_pgid
  if command -v setsid >/dev/null 2>&1; then
    setsid npx next "$next_subcmd" -H 127.0.0.1 -p "$port" </dev/null >>"$log_file" 2>&1 &
    pid=$!
    pgid="$pid"
    isolated_pgid="1"
  else
    npx next "$next_subcmd" -H 127.0.0.1 -p "$port" </dev/null >>"$log_file" 2>&1 &
    pid=$!
    pgid=""
    isolated_pgid="0"
  fi

  cat >"$state_file" <<EOF
RUN_ID=${run_id}
PID=${pid}
PGID=${pgid}
ISOLATED_PGID=${isolated_pgid}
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

cmd_doctor() {
  local run_id=""
  while [[ $# -gt 0 ]]; do
    case "$1" in
      --run-id)
        [[ $# -ge 2 ]] || die "Missing value for --run-id"
        run_id="$2"
        shift 2
        ;;
      *) die "Unknown flag for doctor: $1" ;;
    esac
  done
  [[ -n "$run_id" ]] || die "doctor requires --run-id ID"
  validate_run_id "$run_id"

  require_cmd curl
  require_cmd git
  load_state "$run_id"

  local ok=1

  if [[ -n "$PID" ]] && kill -0 "$PID" 2>/dev/null; then
    echo "[OK] Process alive: PID=${PID} ISOLATED_PGID=${ISOLATED_PGID}"
  else
    echo "[FAIL] Recorded PID=${PID:-missing} is not running" >&2
    ok=0
  fi

  local listener_pids
  listener_pids="$(get_listener_pids "$PORT")"
  if [[ -z "$listener_pids" ]]; then
    echo "[FAIL] Could not verify ownership of port ${PORT} (no listener PID detected via ss/lsof)" >&2
    ok=0
  else
    local owned=0
    local foreign=0
    local lpid
    for lpid in $listener_pids; do
      if [[ -n "$PID" ]] && pid_belongs_to_run "$lpid" "$PID" "$PGID" "$ISOLATED_PGID"; then
        owned=1
      else
        echo "[FAIL] Port ${PORT} listener PID=${lpid} does not belong to run PID=${PID:-none} (PGID=${PGID:-none})" >&2
        foreign=1
      fi
    done
    if [[ "$owned" -eq 1 && "$foreign" -eq 0 ]]; then
      echo "[OK] Port ${PORT} is owned by this run (listener PID(s): $(echo "$listener_pids" | tr '\n' ' '))"
    else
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

  local routes=("/" "/trilhas" "/trilhas/sorting" "/aula/bubble-sort" "/arena" "/analise" "/professores" "/embed/bubble-sort")
  local route code body reason
  for route in "${routes[@]}"; do
    body="$(mktemp)"
    code="$(curl -sS --max-time 5 -o "$body" -w "%{http_code}" "${URL}${route}" 2>/dev/null || echo "000")"
    if [[ "$code" == "200" ]]; then
      if reason="$(check_route_content "$route" "$body")"; then
        echo "[OK] GET ${route} -> 200"
      else
        echo "[FAIL] GET ${route} returned 200 but failed content check: ${reason}" >&2
        ok=0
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

pid_is_alive() {
  local pid="$1"
  kill -0 "$pid" 2>/dev/null || return 1
  local stat
  stat="$(ps -o stat= -p "$pid" 2>/dev/null | tr -d ' ' || true)"
  [[ -n "$stat" && "$stat" != Z* ]]
}

terminate_pid_tree() {
  local root_pid="$1"
  [[ -n "$root_pid" && "$root_pid" =~ ^[0-9]+$ ]] || return 0
  if [[ "$root_pid" == "$$" || "$root_pid" == "$PPID" ]]; then
    return 0
  fi

  local descendants=()
  local d
  while IFS= read -r d; do
    [[ -n "$d" && "$d" != "$$" && "$d" != "$PPID" ]] && descendants+=("$d")
  done < <(collect_descendants "$root_pid")

  local targets=("${descendants[@]}" "$root_pid")
  local t
  for t in "${targets[@]}"; do
    kill -TERM "$t" 2>/dev/null || true
  done

  for _ in $(seq 1 10); do
    local alive=0
    for t in "${targets[@]}"; do
      if pid_is_alive "$t"; then
        alive=1
        break
      fi
    done
    [[ "$alive" -eq 0 ]] && break
    sleep 0.5
  done

  for t in "${targets[@]}"; do
    if pid_is_alive "$t"; then
      kill -KILL "$t" 2>/dev/null || true
    fi
  done
}

cmd_cleanup() {
  local run_id=""
  while [[ $# -gt 0 ]]; do
    case "$1" in
      --run-id)
        [[ $# -ge 2 ]] || die "Missing value for --run-id"
        run_id="$2"
        shift 2
        ;;
      *) die "Unknown flag for cleanup: $1" ;;
    esac
  done
  [[ -n "$run_id" ]] || die "cleanup requires --run-id ID"
  validate_run_id "$run_id"

  local run_dir="${STATE_ROOT}/${run_id}"
  local state_file="${run_dir}/state.env"
  if [[ ! -f "$state_file" ]]; then
    echo "No active state file for ${run_id}; nothing to stop."
    return 0
  fi

  load_state "$run_id"

  local self_pgid parent_pgid
  self_pgid="$(ps -o pgid= -p "$$" 2>/dev/null | tr -d ' ' || true)"
  parent_pgid="$(ps -o pgid= -p "$PPID" 2>/dev/null | tr -d ' ' || true)"

  if [[ "$ISOLATED_PGID" == "1" && -n "$PGID" && "$PGID" == "$PID" && "$PGID" != "$self_pgid" && "$PGID" != "$parent_pgid" ]]; then
    if kill -0 "-${PGID}" 2>/dev/null; then
      kill -TERM "-${PGID}" 2>/dev/null || true
      for _ in $(seq 1 10); do
        kill -0 "-${PGID}" 2>/dev/null || break
        sleep 0.5
      done
      if kill -0 "-${PGID}" 2>/dev/null; then
        kill -KILL "-${PGID}" 2>/dev/null || true
      fi
    fi
  elif [[ -n "$PID" ]]; then
    terminate_pid_tree "$PID"
  fi

  rm -f "$state_file"
  echo "Stopped run ${run_id} (PID=${PID:-unknown}, PORT=${PORT:-unknown})."
  echo "Evidence preserved at: ${EVIDENCE_DIR:-${run_dir}/evidence}"
}

cmd_check_evidence() {
  local run_id=""
  while [[ $# -gt 0 ]]; do
    case "$1" in
      --run-id)
        [[ $# -ge 2 ]] || die "Missing value for --run-id"
        run_id="$2"
        shift 2
        ;;
      *) die "Unknown flag for check-evidence: $1" ;;
    esac
  done
  [[ -n "$run_id" ]] || die "check-evidence requires --run-id ID"
  validate_run_id "$run_id"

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
