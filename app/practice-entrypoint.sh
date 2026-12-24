#!/bin/sh
# The existing skill/gap API is private to this container. Only Spring listens externally.
set -eu
if [ "${TRANSFER_ONCE:-}" = "yes" ]; then
  ready=$(mktemp -d)/verified
  python /app/private_transfer.py "$ready" &
  copy_pid=$!
  while [ ! -f "$ready" ]; do
    kill -0 "$copy_pid" 2>/dev/null || exit 1
    sleep 1
  done
  export DB_HOST="$TARGET_HOST" DB_NAME="$TARGET_NAME" DB_USER="$TARGET_USER" DB_PASSWORD="$TARGET_PASSWORD"
  export SPRING_DATASOURCE_URL="jdbc:postgresql://$DB_HOST:5432/$DB_NAME?sslmode=verify-full&sslfactory=org.postgresql.ssl.DefaultJavaSSLFactory"
  unset TARGET_PASSWORD
fi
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
