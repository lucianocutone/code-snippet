#!/usr/bin/env bash
# Avvia il mock DB (json-server, porta 3000) e il backend Spring Boot.
# Ctrl+C ferma entrambi.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
DB="$ROOT/src/main/resources/static/db.json"

npx --yes json-server --port 3000 "$DB" &
DB_PID=$!
trap 'kill "$DB_PID" 2>/dev/null || true' EXIT INT TERM

cd "$ROOT"
./mvnw spring-boot:run
