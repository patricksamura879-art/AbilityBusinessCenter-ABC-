# Ability Business Center Windows Desktop

The NSIS installer is in `dist/Ability-Business-Center-Setup-1.0.0.exe`.

## Requirement

- PostgreSQL 16 must be installed and running.
- The database `ability_business` must exist.
- For source development, `backend/.env` must contain `DATABASE_URL`, `JWT_SECRET`, and `CORS_ORIGINS`.
- Installed desktop builds receive generated runtime configuration from the approved installer.
- Never reuse or copy development database/JWT credentials into a production installer.

The installer packages the API and frontend. On launch it starts the API and opens `http://127.0.0.1:3000`.

## Building again

Run `npm install`, then `npm run dist`.

The installer is unsigned. Windows SmartScreen may ask you to confirm an unknown publisher.
