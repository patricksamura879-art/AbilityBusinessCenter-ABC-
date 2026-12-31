#!/usr/bin/env bash
set -euo pipefail

: "${DATABASE_URL:?DATABASE_URL is required}"
: "${RESTORE_DUMP:?RESTORE_DUMP is required}"
: "${RESTORE_TARGET_ID:?Set RESTORE_TARGET_ID to the exact target database identity}"
: "${RESTORE_CONFIRMED:?Set RESTORE_CONFIRMED=YES only after verifying the target database}"

if [[ "$RESTORE_CONFIRMED" != "YES" ]]; then
  echo "Refusing restore. Set RESTORE_CONFIRMED=YES after verifying the target database." >&2
  exit 1
fi

target_id="$(psql --dbname="$DATABASE_URL" --no-password --tuples-only --no-align --command="SELECT current_database() || '@' || current_user")"
if [[ "$target_id" != "$RESTORE_TARGET_ID" ]]; then
  echo "Refusing restore: target database identity does not match RESTORE_TARGET_ID." >&2
  exit 1
fi

pg_restore --list "$RESTORE_DUMP" >/dev/null
sha256sum --check "${RESTORE_DUMP}.sha256"
pg_restore --exit-on-error --dbname="$DATABASE_URL" --clean --if-exists --no-owner --no-privileges "$RESTORE_DUMP"
