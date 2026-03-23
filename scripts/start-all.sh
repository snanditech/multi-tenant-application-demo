#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LOG_DIR="$ROOT_DIR/.logs"
RUN_DIR="$ROOT_DIR/.run"
PID_FILE="$RUN_DIR/start-all.pids"

mkdir -p "$LOG_DIR" "$RUN_DIR"
: > "$PID_FILE"

# Fallback for user-level .NET install location.
if [[ -d "$HOME/.dotnet" ]]; then
  export DOTNET_ROOT="${DOTNET_ROOT:-$HOME/.dotnet}"
  export PATH="$PATH:$HOME/.dotnet:$HOME/.dotnet/tools"
fi

need_cmd() {
  if ! command -v "$1" >/dev/null 2>&1; then
    echo "Missing required command: $1" >&2
    exit 1
  fi
}

need_cmd dotnet
need_cmd npm

if [[ -f "$ROOT_DIR/.env" ]]; then
  set -a
  # shellcheck disable=SC1091
  source "$ROOT_DIR/.env"
  set +a
fi

if [[ -z "${APP2_CLIENT_SECRET:-}" ]]; then
  echo "Missing APP2_CLIENT_SECRET. Set it in $ROOT_DIR/.env before running start-all.sh." >&2
  exit 1
fi

if [[ ! -d "$ROOT_DIR/apps/tenant-a/frontend-angular/node_modules" ]]; then
  echo "Installing frontend dependencies (node_modules not found)..."
  (cd "$ROOT_DIR/apps/tenant-a/frontend-angular" && npm install)
fi

declare -a PIDS=()

start_service() {
  local name="$1"
  local cwd="$2"
  shift 2
  local log_file="$LOG_DIR/${name}.log"

  (
    cd "$cwd"
    "$@" >"$log_file" 2>&1
  ) &

  local pid=$!
  PIDS+=("$pid")
  echo "$pid $name" >> "$PID_FILE"
  echo "Started $name (pid=$pid, log=$log_file)"
}

cleanup() {
  trap - EXIT INT TERM
  echo ""
  echo "Stopping all services..."
  for pid in "${PIDS[@]}"; do
    kill "$pid" >/dev/null 2>&1 || true
  done
  wait >/dev/null 2>&1 || true
  echo "Stopped."
}

trap cleanup EXIT INT TERM

start_service "tenant-a-api" \
  "$ROOT_DIR" \
  env DownstreamApiB1__ClientSecret="${APP2_CLIENT_SECRET}" dotnet run --project apps/tenant-a/backend-dotnet-api/TenantA.Backend.Api.csproj --urls "https://localhost:7002;http://localhost:5002"

start_service "tenant-b-api-1" \
  "$ROOT_DIR" \
  dotnet run --project apps/tenant-b/backend-dotnet-api-1/TenantB.Backend.Api1.csproj --urls "https://localhost:7003;http://localhost:5003"

start_service "tenant-b-api-2" \
  "$ROOT_DIR" \
  dotnet run --project apps/tenant-b/backend-dotnet-api-2/TenantB.Backend.Api2.csproj --urls "https://localhost:7004;http://localhost:5004"

start_service "tenant-a-frontend" \
  "$ROOT_DIR/apps/tenant-a/frontend-angular" \
  npm start

echo ""
echo "All services started in parallel."
echo "PID file: $PID_FILE"
echo "Logs:"
echo "  $LOG_DIR/tenant-a-api.log"
echo "  $LOG_DIR/tenant-b-api-1.log"
echo "  $LOG_DIR/tenant-b-api-2.log"
echo "  $LOG_DIR/tenant-a-frontend.log"
echo ""
echo "Press Ctrl+C to stop everything."

wait
