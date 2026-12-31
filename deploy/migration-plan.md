# Controlled database/upload migration plan

This plan is for an approved future cutover. It does not migrate live data.

## Preconditions

- Owner approves Oracle VM, domain/DNS, Netlify URL, cutover window, backup
  retention, and rollback.
- A staging Oracle VM/database and staging Netlify deploy exist.
- Source PostgreSQL is reachable only by an authorized operator.
- Source backup and upload archive are verified by checksum.
- Migration 001, 002, and 003 are reviewed against the source schema.
- A new JWT secret and database application password are generated and stored in
  the approved secret manager; old credentials are not copied.
- The source database is not modified by this preparation.

## 1. Capture source

1. Stop or freeze writes for the capture window.
2. Run `deploy/scripts/backup-postgres.sh` with `DATABASE_URL` and `BACKUP_DIR`.
3. Run `deploy/scripts/backup-uploads.sh` with `UPLOAD_DIR` and `BACKUP_DIR`.
4. Record SHA-256 files, dump size, archive size, UTC timestamp, source database
   identity, PostgreSQL version, application version, and operator.
5. Capture row counts and checksums for users/categories/settings/products/purchases/
   sales/failed_login_attempts if present. Use a read-only SQL query.
6. Capture schema DDL, constraints, indexes, sequences, and `schema_migrations`.
7. Keep the source backup immutable and offline.

## 2. Restore staging

1. Create a disposable staging database and application role.
2. Restore the custom dump with `deploy/scripts/restore-postgres.sh`.
3. Set `RESTORE_CONFIRMED=YES` and `RESTORE_TARGET_ID` only after target verification.
4. Restore uploads to a disposable staging directory with
   `deploy/scripts/restore-uploads.sh`.
5. Compare row counts, SHA-256/aggregate checksums, constraints, indexes, and
   relationships with source capture.
6. Run `npm --prefix backend run migrate` only against staging.
7. For an existing database, do not run migration 001.
   Run `npm --prefix backend run baseline-existing -- --dry-run` against staging.
   The baseline script checks required tables/columns/types/defaults/nullability,
   primary keys, foreign keys, unique constraints, and application indexes.
   It calculates the exact 001 checksum and refuses if compatibility is uncertain.
8. If the dry-run passes, run `npm --prefix backend run baseline-existing`
   against staging. This creates `schema_migrations` only if absent and inserts
   `001_initial.sql` with the exact checksum. It never executes migration 001,
   never alters existing tables, and never deletes records.
9. Apply migration 002 for failed-login persistence.
10. Apply migration 003 for transaction idempotency persistence.
11. Run migrations again and confirm no changes.
12. Validate `schema_migrations` checksums; never edit a migration after application.

## 3. Stage application

1. Install the approved release under `/srv/ability/releases/<release>`.
2. Create protected staging `.env` with staging database URL, JWT secret, exact
   staging CORS origin, a one-time `INITIAL_SETUP_TOKEN`, and
   `UPLOAD_DIR=/srv/ability/uploads`.
3. Start API on staging only, then validate health/ready through HTTPS.
4. Test login, profile, products, image upload/download/delete, settings, purchase,
   sale, stock, weighted cost, reports, reset-disabled behavior, CORS, and
   graceful SIGTERM shutdown.
5. Test PWA install/update/offline shell behavior. API mutations must remain blocked
   offline.
6. Create the staging administrator, remove `INITIAL_SETUP_TOKEN` from the staging
   environment, and restart the API.

## 4. Cutover

1. Freeze source writes and take final source backup.
2. Restore final dump/archive to production staging database/upload directory.
3. Apply migrations 001+002+003 only if the schema reconciliation requires it.
4. Re-run counts/checksums and upload manifest comparison.
5. Start production API, validate health/ready, then switch DNS/Netlify API URL.
6. Run smoke tests with a non-destructive test account or approved test transaction.
7. Keep source database/read-only backup available for rollback.

## 5. Delta/rollback

If writes occurred after the freeze, do not use an ad-hoc SQL copy. Repeat the
final capture/restore or use an approved, reviewed delta export. Never overwrite
production with an older dump.

Rollback: stop writes, retain the current Oracle database/uploads, restore the
source database/upload backup to the approved rollback target, restore source DNS/
Netlify API URL, and validate counts/checksums. A rollback is not a reason to
delete the Oracle copy.

## Duplicate submission note

The frontend generates an idempotency key and sends it with purchases/sales.
The backend stores request hashes and response JSON in `idempotency_keys`.
Retries with the same key return the original response and do not create duplicate
records. A different payload with the same key is rejected.
