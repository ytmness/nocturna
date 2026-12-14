#!/usr/bin/env bash
# Backup diario de Postgres local. Añadir a cron:
#   0 3 * * * /var/www/nocturna/scripts/backup-postgres.sh >> /var/log/nocturna-pg-backup.log 2>&1
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-/var/backups/nocturna-pg}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
DATABASE_URL="${DATABASE_URL:-}"

if [[ -z "$DATABASE_URL" && -f /var/www/nocturna/.env ]]; then
  # shellcheck disable=SC1091
  set -a
  source /var/www/nocturna/.env
  set +a
fi

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "ERROR: DATABASE_URL no definida"
  exit 1
fi

mkdir -p "$BACKUP_DIR"
STAMP=$(date +%Y%m%d_%H%M%S)
OUT="${BACKUP_DIR}/nocturna_${STAMP}.dump"

pg_dump "$DATABASE_URL" --format=custom --file="$OUT"
find "$BACKUP_DIR" -name 'nocturna_*.dump' -mtime +"$RETENTION_DAYS" -delete
echo "Backup OK: $OUT"
