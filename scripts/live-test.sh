#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."
export TEST_ORIGIN=http://127.0.0.1:31837
(cd ../backend && BROWSER_ORIGIN="$TEST_ORIGIN" exec .venv/bin/python -m uvicorn app.main:app --host 127.0.0.1 --port 31838) &
api=$!
node_modules/.bin/next start -H 127.0.0.1 -p 31837 &
web=$!
trap 'kill "$api" "$web" 2>/dev/null || true' EXIT
for attempt in {1..30}; do
  kill -0 "$api"; kill -0 "$web"
  if curl -fs "$TEST_ORIGIN" >/dev/null && curl -fs http://127.0.0.1:31838/health >/dev/null; then break; fi
  sleep 1
done
kill -0 "$api"; kill -0 "$web"
node scripts/live-booking.mjs "$@"
