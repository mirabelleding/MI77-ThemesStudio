#!/usr/bin/env bash

set -euo pipefail

unset VIRTUAL_ENV

cd "$(dirname "$0")/.."

PORT="${1:-8000}"
URL="http://localhost:${PORT}"

uv run python -m themes_studio.build

uv run python -m http.server "$PORT" \
    --bind 127.0.0.1 \
    --directory build/website &

PID=$!
trap 'kill "$PID" 2>/dev/null || true' EXIT

until curl --silent --fail "$URL" >/dev/null; do
    if ! kill -0 "$PID" 2>/dev/null; then
        exit 1
    fi

    sleep 0.2
done

open "$URL"

wait "$PID"