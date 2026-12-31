#!/usr/bin/env bash
set -euo pipefail

: "${UPLOAD_DIR:?UPLOAD_DIR is required}"
: "${BACKUP_DIR:?BACKUP_DIR is required}"

timestamp="$(date -u +%Y%m%dT%H%M%SZ)"
mkdir -p "$BACKUP_DIR"
tar -C "$(dirname "$UPLOAD_DIR")" -czf "$BACKUP_DIR/ability-uploads-$timestamp.tar.gz" "$(basename "$UPLOAD_DIR")"
sha256sum "$BACKUP_DIR/ability-uploads-$timestamp.tar.gz" > "$BACKUP_DIR/ability-uploads-$timestamp.tar.gz.sha256"
sha256sum --check "$BACKUP_DIR/ability-uploads-$timestamp.tar.gz.sha256"
