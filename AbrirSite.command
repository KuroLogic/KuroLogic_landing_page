#!/bin/bash
set -euo pipefail

DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$DIR"

npm run build >/dev/null 2>&1 || true
if [ ! -d "$DIR/dist" ]; then
  echo "Gerando build de produção do front-end kurologic_..."
  npm run build
fi

PORT=4173
URL="http://127.0.0.1:${PORT}/"
echo "Iniciando kurologic_ em ${URL}"

(sleep 1 && open "${URL}") &

exec node server.mjs
