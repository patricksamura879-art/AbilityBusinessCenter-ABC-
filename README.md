# Ability Business Center

## Structure

- `frontend/` - browser application and static assets.
- `backend/` - Express API, PostgreSQL access, authentication, uploads, and migrations.
- `docker-compose.yml` - local PostgreSQL development service.
- `.env.example` - environment template for the project.
- `backend/.env.example` - API environment template.

## Run locally

1. Install PostgreSQL and create `ability_business`, or run `docker compose up -d postgres`.
2. Copy `backend/.env.example` to `backend/.env`, replace secrets/passwords, and set a fresh random `INITIAL_SETUP_TOKEN` for a new database.
3. Run `npm --prefix backend install`.
4. Run `npm --prefix backend run migrate`.
5. Run `npm --prefix backend run dev`.
6. Open `http://localhost:3000` and create the first administrator using the one-time setup token configured as `INITIAL_SETUP_TOKEN`.

Docker is optional, and Docker is not installed in the current environment.

## API

- `POST /api/auth/login`
- `GET/POST/PATCH/DELETE /api/products`
- `GET/POST /api/purchases`
- `GET/POST /api/sales`
- `GET /api/reports/summary`
- `GET /api/reports/product-profitability`
- `GET /api/health`

Product image uploads use `multipart/form-data`. They are stored on local disk for local/standalone runs and in Netlify Blobs for the hosted production app.

## Security and first run

Use a strong JWT secret and PostgreSQL password. PINs are stored as bcrypt hashes. First administrator setup is one-time and requires `INITIAL_SETUP_TOKEN`; remove that value after setup in hosted environments. The desktop installer generates and displays its one-time setup token.

## Database as the source of truth

The production browser/PWA and the **Shared Windows installer 1.1.0** use the same authenticated PostgreSQL API at [ability-business-center.netlify.app](https://ability-business-center.netlify.app). A sale entered from either shared client is stored in the same production database and appears in the owner interface. The shared Windows app requires internet access and does not contain database credentials.

The older Windows installer 1.0.1 is standalone and keeps a separate local database. Do not use it when shared records are required. Production currently has the 77-product catalog and no historical purchase or sales records. JSON export is available for reporting and backup; restoring an export is an operator-managed database procedure.
