#!/usr/bin/env bash
set -euo pipefail

: "${UPLOAD_DIR:?UPLOAD_DIR is required}"
: "${RESTORE_ARCHIVE:?RESTORE_ARCHIVE is required}"
: "${RESTORE_TARGET_ID:?Set RESTORE_TARGET_ID to the exact absolute upload directory}"
: "${RESTORE_CONFIRMED:?Set RESTORE_CONFIRMED=YES only after verifying the target directory}"

if [[ "$RESTORE_CONFIRMED" != "YES" ]]; then
  echo "Refusing restore. Set RESTORE_CONFIRMED=YES after verifying the target directory." >&2
  exit 1
fi

if [[ "$UPLOAD_DIR" != "$RESTORE_TARGET_ID" ]]; then
  echo "Refusing restore: upload target does not match RESTORE_TARGET_ID." >&2
  exit 1
fi
if [[ "$UPLOAD_DIR" == "/" || "$UPLOAD_DIR" == "$(dirname "$UPLOAD_DIR")" ]]; then
  echo "Refusing restore to a filesystem root or parent directory." >&2
  exit 1
fi

mkdir -p "$UPLOAD_DIR"
sha256sum --check "${RESTORE_ARCHIVE}.sha256"
tar -C "$(dirname "$UPLOAD_DIR")" -xzf "$RESTORE_ARCHIVE"
