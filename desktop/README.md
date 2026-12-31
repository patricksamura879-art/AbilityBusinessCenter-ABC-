# Ability Business Center Windows Desktop

Two Windows installers are available:

- `dist/Ability-Business-Center-Setup-1.0.1.exe` is the standalone release. It owns a local PostgreSQL database on that PC.
- `dist-shared/Ability-Business-Center-Shared-Setup-1.1.0.exe` opens the hosted production app. It uses the same API and database as the web version and does not keep database credentials on the PC.

## Installer and first launch

Run `dist/Ability-Business-Center-Setup-1.0.1.exe`. The installer sets up PostgreSQL, creates the application database and grants, prepares writable image storage, and packages the API and frontend. Save the one-time setup token shown at the end of installation, then use it to create the first administrator when the app opens. The database is local to that PC.

Back up the database and product images by running `resources/backup-database.ps1` from the installed application's `resources` directory. Keep both generated files and their SHA-256 sidecars in a protected location. Test restores on a separate database before relying on a backup.

For source development, `backend/.env` must contain `DATABASE_URL` and a strong `JWT_SECRET`. Never reuse or copy development credentials into a production deployment.

## Shared Windows app

`npm run dist:shared` builds the shared installer. It requires an internet connection and opens `https://ability-business-center.netlify.app`. The production health check and owner login have passed. Test the installer on the owner's PC before handover.

## Building again

Run `npm install`, then `npm run dist`.

The installer is unsigned. Windows SmartScreen may ask you to confirm an unknown publisher.
