# Ability Business Center owner handover

Release candidate: Windows installer 1.0.1

Installer SHA-256: `E805BEBCA7BCF04827414A2278AB575CD4577E50FCA35B32DB4971AB77E6FCD9`

Handover status: **not yet accepted on the owner's PC**

Shared Windows installer candidate: `desktop/dist-shared/Ability-Business-Center-Shared-Setup-1.1.0.exe`

Shared installer SHA-256: `325D8BEB2D1D6F51FB7FFE58C253997536384A3126683E2DB0582250CC54922A`

Production is live, but owner-PC acceptance is still required before handover.

## What has been verified in the project workspace

- Backend test suite: 12 passed.
- JavaScript source syntax checks: passed.
- PowerShell installer and backup script syntax checks: passed.
- Updated backend runtime bundle and Windows NSIS installer: built.
- First administrator setup requires a one-time token and cannot be repeated after a user exists.
- Desktop installer schema includes login-throttling and idempotency tables.
- Runtime API uses loopback and the installer chooses an available local API port.
- Desktop upload files are configured for a writable ProgramData directory.

## Before giving the installer to the owner

- Confirm the owner wants a **standalone Windows system**. Its database is local to that PC and does not automatically sync with a hosted PWA or another desktop installation.
- Keep the installer, database backups, upload archives, and setup token private.
- Record the installer SHA-256 with `Get-FileHash -Algorithm SHA256` and send it with the installer through a trusted channel.
- The installer is unsigned. Windows may show a SmartScreen publisher warning.
- Do not install this release over the existing development PC. It currently has PostgreSQL 16 and 17 services; validate on a clean owner PC or disposable Windows VM.

## Owner PC acceptance test

1. Install on a clean supported Windows PC using an administrator account.
2. Save the setup token displayed by the installer. Do not send it in a public message.
3. Launch the application and create the first administrator with a 6-8 digit PIN.
4. Sign out and sign back in. Confirm a wrong PIN is rejected.
5. Add a test product with an image; restart the app and confirm the image remains.
6. Record a purchase and confirm stock and weighted cost update.
7. Record a sale and confirm stock, sales totals, and reports update.
8. Change the business name/currency and confirm they remain after restart.
9. Export the JSON report backup and run `resources/backup-database.ps1` from the installed app's resources folder. Confirm a `.dump` and uploads `.tar.gz` each have a `.sha256` file.
10. Restart Windows and confirm the app opens and the data remains.
11. Test a database restore only into a separate new database with `resources/restore-database-test.ps1 -DumpPath <dump> -TargetDatabase ability_business_restore_<UTC timestamp> -ConfirmRestore`. Never test restore against the owner's live database. Confirm the restored tables/counts and remove the test database through an approved admin procedure.
12. Record the owner, PC name, release/version, test date, backup location, and any failed steps.

## Hosting and shared-device acceptance

The live shared web/PWA system is available at [Ability Business Center](https://ability-business-center.netlify.app). Its API health check and production admin login passed; the production database has 77 products and 7 categories. The 1.1.0 Shared Windows installer opens this same production app. The staging preview remains available for testing at [the staging link](https://6b35a3b5dfcfc9dff8895890--ability-business-center.netlify.app).

The older Windows installer is standalone and uses its own local database. Use only the Shared Windows installer when the owner expects records to match web/mobile. Production has no imported purchase or sales history, so its reports start without past transaction records.

Complete the owner-PC acceptance test before handover. Verify a sale from one shared device appears in the owner interface on another device. Do not use the staging URL for live shop sales.

## Acceptance record

- Owner: ______________________________
- PC / environment: ____________________
- Release and installer SHA-256: ________
- Test date: ___________________________
- Backup location: _____________________
- Result / outstanding issues: __________
- Owner acceptance: ____________________
