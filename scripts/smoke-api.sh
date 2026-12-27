#!/bin/sh
# Starts the built API with generated settings and waits until it reports that the database is
# reachable. Used in CI. Needs `pnpm build` and PostgreSQL from apps/api/.env.example.
set -eu
cd "$(dirname "$0")/.."

[ -f apps/api/.env ] || node scripts/setup-env.mjs

cd apps/api
node dist/main.js &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT

for _ in $(seq 1 30); do
  # Stop early if the process died, otherwise another server could answer on this port.
  kill -0 "$pid" 2>/dev/null || { echo "API exited" >&2; exit 1; }
  if curl -fsS --max-time 3 "http://localhost:${PORT:-3000}/health/ready"; then
    echo
    exit 0
  fi
  sleep 1
done
echo "API is not ready" >&2
exit 1
