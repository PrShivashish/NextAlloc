#!/bin/sh
# The existing skill/gap API is private to this container. Only Spring listens externally.
set -eu
python -m uvicorn main:app --host 127.0.0.1 --port 8000 --no-access-log --limit-concurrency 12 &
ai_pid=$!
"$@" &
web_pid=$!
stop() {
  kill "$ai_pid" "$web_pid" 2>/dev/null || true
  wait "$ai_pid" 2>/dev/null || true
  wait "$web_pid" 2>/dev/null || true
}
trap 'stop; exit 0' INT TERM
while kill -0 "$web_pid" 2>/dev/null && kill -0 "$ai_pid" 2>/dev/null; do
  sleep 3
done
stop
exit 1
