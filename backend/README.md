# Ability Business Center API

## Requirements

- Node.js 20+
- PostgreSQL 16+ (or Docker with Docker Compose)

## Setup

1. Copy `.env.example` to `.env` and change all defaults.
2. Start PostgreSQL, or run `docker compose up -d postgres` from the project root.
3. Run `npm install`.
4. Run `npm run migrate`.
5. Run `npm run dev`.

The API and frontend are served at `http://localhost:3000` by default.

Create the first database user by inserting a bcrypt hash for your chosen PIN. Do not add plain PINs to source control.
