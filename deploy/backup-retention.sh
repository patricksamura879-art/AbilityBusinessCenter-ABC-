#!/usr/bin/env bash
set -euo pipefail

: "${BACKUP_DIR:?BACKUP_DIR is required}"
: "${RETENTION_DAYS:?RETENTION_DAYS is required}"

if [[ ! "$RETENTION_DAYS" =~ ^[1-9][0-9]*$ ]]; then
  echo "RETENTION_DAYS must be a positive whole number." >&2
  exit 1
fi
if [[ ! -d "$BACKUP_DIR" ]]; then
  echo "BACKUP_DIR must be an existing directory." >&2
  exit 1
fi
BACKUP_DIR="$(realpath "$BACKUP_DIR")"
if [[ "$BACKUP_DIR" == "/" ]]; then
  echo "Refusing to apply backup retention to the filesystem root." >&2
  exit 1
fi

find "$BACKUP_DIR" -type f \( -name 'ability_business-*.dump' -o -name 'ability-uploads-*.tar.gz' \
  -o -name 'ability_business-*.dump.sha256' -o -name 'ability-uploads-*.tar.gz.sha256' \) \
  -mtime "+$RETENTION_DAYS" -delete

echo "Retention complete for files older than $RETENTION_DAYS days."
