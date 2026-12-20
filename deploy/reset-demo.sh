#!/usr/bin/env bash
set -euo pipefail

# Reset manual database & upload storage untuk instance demo (mis. demo.siakad.sambastech.web.id).
# Untuk reset otomatis berkala, cukup set DEMO_RESET_INTERVAL_HOURS=4 di .env.

APP_DIR="${SIAP_DIR:-$(cd "$(dirname "$0")/.." && pwd)}"
cd "$APP_DIR"

if [ ! -f .env ]; then
  echo "File .env tidak ditemukan di $APP_DIR" >&2
  exit 1
fi

set -a
# shellcheck disable=SC1091
. ./.env
set +a

if [ "${DEMO_MODE:-false}" != "true" ]; then
  echo "DIBATALKAN: reset-demo.sh hanya boleh dijalankan jika DEMO_MODE=true di .env" >&2
  exit 1
fi

DB_NAME="${POSTGRES_DB:-siap_sekolah_demo}"
DB_USER="${POSTGRES_USER:-siap_migrate}"
if ! printf '%s' "$DB_NAME" | grep -iq 'demo'; then
  echo "DIBATALKAN: nama database ($DB_NAME) harus mengandung kata 'demo'." >&2
  exit 1
fi

echo "[$(date -Iseconds)] Memulai reset instance demo ($DB_NAME)..."

docker compose exec -T db psql -U "$DB_USER" -d "$DB_NAME" \
  -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"

docker compose exec -T api sh -lc '
  rm -rf /app/apps/api/storage/* &&
  NODE_ENV=development pnpm exec prisma migrate deploy &&
  node dist/cli/sync-catalog.js &&
  NODE_ENV=development pnpm exec tsx prisma/seed.ts &&
  NODE_ENV=development pnpm exec tsx prisma/seed-demo.ts
'

echo "[$(date -Iseconds)] Reset instance demo selesai."
