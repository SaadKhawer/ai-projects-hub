#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

cleanup() {
  trap - EXIT INT TERM
  kill 0 || true
}
trap cleanup EXIT INT TERM

(cd "$ROOT/ml-service" && .venv/bin/python -u -m uvicorn main:app --host 127.0.0.1 --port 8001) &
(cd "$ROOT/chest-service" && .venv/bin/python -u -m uvicorn main:app --host 127.0.0.1 --port 8002) &
(cd "$ROOT/backend" && .venv/bin/python -u -m uvicorn main:app --host 127.0.0.1 --port 8000) &
(cd "$ROOT/frontend" && npm run dev) &

echo "AI Projects Hub running:"
echo "  Frontend: http://localhost:5173"
echo "  Backend : http://127.0.0.1:8000/docs"
echo "  ML API  : http://127.0.0.1:8001/health"
echo "  Chest   : http://127.0.0.1:8002/health"

wait
