#!/usr/bin/env bash
set -Eeuo pipefail

# Backup harian atomik SIAP Sekolah (PostgreSQL dump + volume api_storage)
# ke manggavps (/srv/backup/siap-sekolah/) dengan kebijakan OVERWRITE LATEST ONLY.
# TIDAK mengunggah ke Cloudflare R2.
#
# Dependensi: docker, sftp, sha256sum, mktemp, tar, curl (opsional untuk alert)
# Pemakaian:
#   ./scripts/backup-to-manggavps.sh [--dry-run]

readonly SCRIPT_NAME="$(basename "$0")"
readonly APP_DIR="${SIAP_DIR:-$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)}"

# Konfigurasi default (dapat ditimpa lewat environment atau .env.backup)
DRY_RUN=false
COMPOSE_FILES="${SIAP_COMPOSE_FILES:--f docker-compose.prod.yml -f docker-compose.dokploy.yml}"
DB_SERVICE="${SIAP_DB_SERVICE:-db}"
DB_NAME="${POSTGRES_DB:-siap_sekolah}"
DB_USER="${POSTGRES_USER:-siap_migrate}"
STORAGE_VOLUME="${SIAP_STORAGE_VOLUME:-siap-sekolah_api_storage}"

SFTP_HOST="${BACKUP_SFTP_HOST:-100.97.73.46}"
SFTP_PORT="${BACKUP_SFTP_PORT:-22}"
SFTP_USER="${BACKUP_SFTP_USER:-bkmanggis}"
SFTP_KEY="${BACKUP_SFTP_KEY:-/root/.ssh/id_ed25519_bkmanggis}"
REMOTE_DIR="${BACKUP_REMOTE_DIR:-siap-sekolah}"
ALERT_WEBHOOK_URL="${BACKUP_ALERT_WEBHOOK_URL:-}"

TMP_DIR=""

log() {
  local level="$1"
  shift
  printf '[%s] [%s] %s: %s\n' "$(date -Iseconds)" "$level" "$SCRIPT_NAME" "$*"
}

notify_failure() {
  local line="$1"
  local msg="Backup SIAP Sekolah GAGAL di $(hostname) pada baris ${line}."
  log "ERROR" "$msg"
  if [[ -n "$ALERT_WEBHOOK_URL" ]] && command -v curl >/dev/null 2>&1; then
    curl -fsS --max-time 10 -X POST "$ALERT_WEBHOOK_URL" \
      -H 'Content-Type: application/json' \
      -d "{\"title\":\"Backup SIAP Sekolah Gagal\",\"message\":\"${msg}\",\"priority\":8}" \
      >/dev/null 2>&1 || true
  fi
}

cleanup() {
  if [[ -n "$TMP_DIR" && -d "$TMP_DIR" ]]; then
    rm -rf "$TMP_DIR"
  fi
}

trap cleanup EXIT
trap 'notify_failure "$LINENO"' ERR

parse_args() {
  while [[ $# -gt 0 ]]; do
    case "$1" in
      --dry-run)
        DRY_RUN=true
        shift
        ;;
      -h|--help)
        printf 'Pemakaian: %s [--dry-run]\n' "$SCRIPT_NAME"
        exit 0
        ;;
      *)
        log "ERROR" "Argumen tidak dikenal: $1"
        exit 2
        ;;
    esac
  done
}

require_cmd() {
  local cmd="$1"
  if ! command -v "$cmd" >/dev/null 2>&1; then
    log "ERROR" "Perintah wajib tidak ditemukan: $cmd"
    exit 1
  fi
}

load_env_file() {
  local env_file="$1"
  [[ -f "$env_file" ]] || return 0
  local line key val
  while IFS= read -r line || [[ -n "$line" ]]; do
    line="${line%$'\r'}"
    [[ -z "$line" || "$line" =~ ^[[:space:]]*# ]] && continue
    [[ "$line" == *=* ]] || continue
    key="${line%%=*}"
    val="${line#*=}"
    key="${key//[[:space:]]/}"
    [[ "$key" =~ ^[A-Za-z_][A-Za-z0-9_]*$ ]] || continue
    if [[ "$val" =~ ^\"(.*)\"$ ]]; then
      val="${BASH_REMATCH[1]}"
    elif [[ "$val" =~ ^\'(.*)\'$ ]]; then
      val="${BASH_REMATCH[1]}"
    fi
    printf -v "$key" '%s' "$val"
    export "$key"
  done < "$env_file"
}

main() {
  parse_args "$@"
  cd "$APP_DIR"

  load_env_file "${APP_DIR}/.env"
  load_env_file "${APP_DIR}/.env.backup"

  COMPOSE_FILES="${SIAP_COMPOSE_FILES:-$COMPOSE_FILES}"
  DB_SERVICE="${SIAP_DB_SERVICE:-$DB_SERVICE}"
  DB_NAME="${POSTGRES_DB:-$DB_NAME}"
  DB_USER="${POSTGRES_USER:-$DB_USER}"
  STORAGE_VOLUME="${SIAP_STORAGE_VOLUME:-$STORAGE_VOLUME}"
  SFTP_HOST="${BACKUP_SFTP_HOST:-$SFTP_HOST}"
  SFTP_PORT="${BACKUP_SFTP_PORT:-$SFTP_PORT}"
  SFTP_USER="${BACKUP_SFTP_USER:-$SFTP_USER}"
  SFTP_KEY="${BACKUP_SFTP_KEY:-$SFTP_KEY}"
  REMOTE_DIR="${BACKUP_REMOTE_DIR:-$REMOTE_DIR}"
  ALERT_WEBHOOK_URL="${BACKUP_ALERT_WEBHOOK_URL:-$ALERT_WEBHOOK_URL}"

  require_cmd docker
  require_cmd sftp
  require_cmd sha256sum
  require_cmd mktemp

  if [[ "$DRY_RUN" == "true" ]]; then
    log "INFO" "DRY-RUN aktif. Tidak ada data yang ditulis atau diunggah."
    log "INFO" "APP_DIR=${APP_DIR} DB=${DB_NAME} (user=${DB_USER}) VOLUME=${STORAGE_VOLUME}"
    log "INFO" "Target SFTP=${SFTP_USER}@${SFTP_HOST}:${SFTP_PORT}/${REMOTE_DIR} (key=${SFTP_KEY})"
    exit 0
  fi

  if [[ ! -r "$SFTP_KEY" ]]; then
    log "ERROR" "SSH key SFTP tidak ditemukan atau tidak terbaca: $SFTP_KEY"
    exit 1
  fi

  TMP_DIR="$(mktemp -d -t siap-backup.XXXXXX)"
  chmod 700 "$TMP_DIR"

  local db_dump="${TMP_DIR}/siap-sekolah-latest.dump"
  local storage_tar="${TMP_DIR}/siap-sekolah-storage-latest.tar.gz"
  local checksum_file="${TMP_DIR}/siap-sekolah-latest.sha256"

  log "INFO" "Mengambil dump PostgreSQL (${DB_NAME})..."
  # shellcheck disable=SC2086
  docker compose $COMPOSE_FILES exec -T "$DB_SERVICE" \
    pg_dump -U "$DB_USER" -d "$DB_NAME" --format=custom --no-owner --no-privileges \
    > "$db_dump"

  if [[ ! -s "$db_dump" ]]; then
    log "ERROR" "File dump database kosong."
    exit 1
  fi

  log "INFO" "Mengarsipkan volume upload storage (${STORAGE_VOLUME})..."
  if docker volume inspect "$STORAGE_VOLUME" >/dev/null 2>&1; then
    docker run --rm \
      -v "${STORAGE_VOLUME}:/data:ro" \
      -v "${TMP_DIR}:/out" \
      alpine:3.21 \
      tar -czf /out/siap-sekolah-storage-latest.tar.gz -C /data .
  else
    log "WARN" "Volume ${STORAGE_VOLUME} belum ada; membuat arsip kosong."
    tar -czf "$storage_tar" -T /dev/null
  fi

  (
    cd "$TMP_DIR"
    sha256sum siap-sekolah-latest.dump siap-sekolah-storage-latest.tar.gz > "$checksum_file"
  )

  log "INFO" "Mengunggah backup atomik (overwrite latest) ke ${SFTP_USER}@${SFTP_HOST}:${REMOTE_DIR}..."
  sftp -i "$SFTP_KEY" -P "$SFTP_PORT" -o BatchMode=yes -o StrictHostKeyChecking=accept-new \
    "${SFTP_USER}@${SFTP_HOST}" <<SFTP_EOF
-mkdir ${REMOTE_DIR}
cd ${REMOTE_DIR}
put ${db_dump} siap-sekolah-latest.dump.tmp
put ${storage_tar} siap-sekolah-storage-latest.tar.gz.tmp
put ${checksum_file} siap-sekolah-latest.sha256.tmp
-rm siap-sekolah-latest.dump
rename siap-sekolah-latest.dump.tmp siap-sekolah-latest.dump
-rm siap-sekolah-storage-latest.tar.gz
rename siap-sekolah-storage-latest.tar.gz.tmp siap-sekolah-storage-latest.tar.gz
-rm siap-sekolah-latest.sha256
rename siap-sekolah-latest.sha256.tmp siap-sekolah-latest.sha256
ls -lh
SFTP_EOF

  log "INFO" "Backup selesai (DB=$(du -h "$db_dump" | cut -f1), Storage=$(du -h "$storage_tar" | cut -f1))."
}

main "$@"
