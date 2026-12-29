#!/usr/bin/env bash
set -euo pipefail

: "${BACKUP_DIR:?BACKUP_DIR is required}"
: "${RETENTION_DAYS:?RETENTION_DAYS is required}"

find "$BACKUP_DIR" -type f \( -name 'ability_business-*.dump' -o -name 'ability-uploads-*.tar.gz' \
  -o -name 'ability_business-*.dump.sha256' -o -name 'ability-uploads-*.tar.gz.sha256' \) \
  -mtime "+$RETENTION_DAYS" -delete

echo "Retention complete for files older than $RETENTION_DAYS days."
