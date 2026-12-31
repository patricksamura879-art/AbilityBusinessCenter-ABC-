#!/usr/bin/env bash
set -euo pipefail

: "${DATABASE_URL:?DATABASE_URL is required}"
: "${BACKUP_DIR:?BACKUP_DIR is required}"

timestamp="$(date -u +%Y%m%dT%H%M%SZ)"
mkdir -p "$BACKUP_DIR"
pg_dump --dbname="$DATABASE_URL" --format=custom --compress=9 --file="$BACKUP_DIR/ability_business-$timestamp.dump"
sha256sum "$BACKUP_DIR/ability_business-$timestamp.dump" > "$BACKUP_DIR/ability_business-$timestamp.dump.sha256"
sha256sum --check "$BACKUP_DIR/ability_business-$timestamp.dump.sha256"
