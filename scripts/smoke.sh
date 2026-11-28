#!/usr/bin/env bash
# Boots the production build (`node dist/main`) against a throw-away embedded PostgreSQL and drives the main
# HTTP flows over real HTTP (scripts/flows.ts): login, roles, CRUD, attendance, statistics, export.
# Then checks health probes, security headers and graceful shutdown (SIGTERM -> clean exit).
#   npm run smoke
set -euo pipefail
cd "$(dirname "$0")/.."

PORT="${SMOKE_PORT:-3199}"
DB_PORT="${SMOKE_DB_PORT:-54332}"
DB_URL="postgres://activity:activity@localhost:${DB_PORT}/smoke"
BASE="http://localhost:${PORT}"
LOG="$(mktemp)"
APP_PID=""

cleanup() {
  [ -n "$APP_PID" ] && kill "$APP_PID" 2>/dev/null || true
  npx ts-node scripts/smoke-db.ts stop || true
  rm -f "$LOG"
}
trap cleanup EXIT

fail() { echo "SMOKE FAILED: $1" >&2; echo "--- application log ---" >&2; tail -n 30 "$LOG" >&2; exit 1; }

echo "== build"
npm run build --silent

echo "== database"
npx ts-node scripts/smoke-db.ts start smoke

echo "== start (node dist/main)"
NODE_ENV=production PORT="$PORT" LOG_LEVEL=info \
  DATABASE_HOST=localhost DATABASE_PORT="$DB_PORT" DATABASE_NAME=smoke \
  DATABASE_USERNAME=activity DATABASE_PASSWORD=activity DATABASE_DISABLE_SSL=true \
  JWT_SECRET=smoke-test-secret-value THROTTLE_LIMIT=100000 \
  node dist/main >"$LOG" 2>&1 &
APP_PID=$!

for _ in $(seq 1 60); do
  curl -sf "$BASE/health/ready" >/dev/null 2>&1 && break
  kill -0 "$APP_PID" 2>/dev/null || fail "the application exited during start"
  sleep 0.5
done
curl -sf "$BASE/health/ready" >/dev/null || fail "readiness never became healthy"

echo "== probes and headers"
curl -sf "$BASE/health/live" | grep -q '"status":"ok"' || fail "liveness"
curl -sI "$BASE/health/live" | grep -qi '^x-content-type-options: nosniff' || fail "helmet headers missing"
curl -sf "$BASE/-json" >/dev/null || fail "OpenAPI document is not served"
[ "$(curl -s -o /dev/null -w '%{http_code}' "$BASE/category/all")" = "401" ] || fail "anonymous request was not rejected"

echo "== flows"
npx ts-node scripts/flows.ts "$BASE" "$DB_URL" --check >/dev/null || fail "an HTTP flow did not behave as expected"

echo "== graceful shutdown"
kill -TERM "$APP_PID"
for _ in $(seq 1 40); do kill -0 "$APP_PID" 2>/dev/null || break; sleep 0.25; done
if kill -0 "$APP_PID" 2>/dev/null; then fail "did not shut down within 10 seconds of SIGTERM"; fi
wait "$APP_PID" && STATUS=0 || STATUS=$?
APP_PID=""
# Nest closes the app (draining requests, closing the pool) and then re-raises the signal: 143 = 128 + SIGTERM.
[ "$STATUS" = "0" ] || [ "$STATUS" = "143" ] || fail "exit status $STATUS after SIGTERM"

echo "SMOKE OK"
