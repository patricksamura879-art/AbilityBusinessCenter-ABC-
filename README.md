# Ability Business Center

## Structure

- `frontend/` - browser application and static assets.
- `backend/` - Express API, PostgreSQL access, authentication, uploads, and migrations.
- `docker-compose.yml` - local PostgreSQL development service.
- `.env.example` - environment template for the project.
- `backend/.env.example` - API environment template.

## Run locally

1. Install PostgreSQL and create `ability_business`, or run `docker compose up -d postgres`.
2. Copy `backend/.env.example` to `backend/.env` and replace secrets/passwords.
3. Run `npm --prefix backend install`.
4. Run `npm --prefix backend run migrate`.
5. Run `npm --prefix backend run dev`.
6. Open `http://localhost:3000`.

Docker is optional, and Docker is not installed in the current environment.

## API

- `POST /api/auth/login`
- `GET/POST/PATCH/DELETE /api/products`
- `GET/POST /api/purchases`
- `GET/POST /api/sales`
- `GET /api/reports/summary`
- `GET /api/reports/product-profitability`
- `GET /api/health`

Product image uploads use `multipart/form-data` and are stored in `backend/uploads/`.

## Security

Use a strong JWT secret and PostgreSQL password. PINs are stored as bcrypt hashes, but the mobile PIN screen is a UI preview until its API contract is connected.

## Database as the source of truth

Desktop and mobile use the same authenticated PostgreSQL API. Products, purchases, sales, and application settings are loaded from the database. Browser local storage is no longer used for business records. JSON export remains available for reporting/backups, while restore/import must be implemented as a server-approved operation.
