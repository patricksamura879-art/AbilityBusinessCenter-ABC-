# Oracle/Netlify deployment preparation package

For the current same-origin Netlify draft preview backed by the Neon staging branch, see [netlify-staging.md](netlify-staging.md). The Oracle instructions below remain an alternative deployment path.

These files prepare a future deployment. They do not deploy, create cloud resources,
modify live configuration, migrate a live database, rotate credentials, or copy data.

## Files

- `oracle-ubuntu-setup.sh`: future Ubuntu VM package/user/directory/firewall setup.
  It intentionally does not create a database, deploy application files, migrate,
  write secrets, configure TLS, or start the application.
- `env.production.example`: production environment template; copy to a protected
  `/srv/ability/current/backend/.env` only during an approved deployment.
- `ability.service`: systemd unit for the Express API.
- `nginx.conf.example`: Nginx HTTPS reverse proxy template.
- `Caddyfile.example`: Caddy HTTPS reverse proxy alternative.
- `backup-retention.sh`: future local retention policy for database/upload backups.
- `scripts/backup-postgres.sh`, `scripts/backup-uploads.sh`: existing backup scripts.
- `scripts/restore-postgres.sh`, `scripts/restore-uploads.sh`: existing guarded restore scripts.
- `migration-plan.md`: controlled database/upload migration and rollback plan.
- `netlify.toml.example`: future Netlify static/PWA build configuration.
- `netlify-build.sh`: future Netlify build-time runtime-config generator.
- `netlify-env.example`: Netlify build environment template.

## Oracle VM future sequence

1. Approve architecture, VM shape, region, domain, DNS, cost, and backup retention.
2. Run `oracle-ubuntu-setup.sh` only on a newly approved VM.
3. Install Node.js 20+ using the approved NodeSource or package method.
4. Install PostgreSQL 16+ from the official PostgreSQL apt repository.
   Verify `psql --version`, configure `listen_addresses` to localhost/private,
   configure `pg_hba.conf`, and create a dedicated application role/database.
   Never expose 5432 publicly.
5. Copy application package to `/srv/ability/releases/<release>`.
6. Copy `env.production.example` to protected `/srv/ability/current/backend/.env`,
   replace every placeholder, set `UPLOAD_DIR=/srv/ability/uploads`, and generate
   a unique `INITIAL_SETUP_TOKEN` before first start.
7. Set `.env` ownership to root:ability and mode 0640.
   Install `ability.service`, run `systemctl daemon-reload`, enable/start only after
   the approved release and database are ready.
8. Install one reverse proxy template, configure DNS, obtain HTTPS certificate,
   and allow only ports 22/80/443 through UFW.
9. Validate `/api/health` and `/api/ready` through HTTPS.
10. Run migrations only on an approved staging or cutover database.
11. Create the first administrator with the setup token, remove
    `INITIAL_SETUP_TOKEN` from the backend environment, and restart the API.

## Recommended HTTPS primary: Caddy

Caddy is recommended for the first Oracle deployment because it obtains and renews
Let's Encrypt certificates automatically, has a simpler configuration, and reduces
manual certificate lifecycle mistakes. Nginx remains supported for operators who
prefer explicit Nginx/Certbot control.

## PostgreSQL 16+ installation

Use the official PostgreSQL apt repository for Ubuntu. After installation:

```bash
psql --version
sudo systemctl status postgresql
sudo -u postgres psql -c 'SHOW server_version;'
sudo -u postgres psql -c "SHOW listen_addresses;"
```

Set `listen_addresses = '127.0.0.1'` for same-VM Express. Use a private interface
address only if the API is on another VM. Configure `pg_hba.conf` to allow only
the application role from localhost/private network. Never add 0.0.0.0/0.

Create a dedicated application role/database:

```bash
sudo -u postgres psql -c "CREATE ROLE ability_app LOGIN PASSWORD 'GENERATE_SEPARATE_PASSWORD';"
sudo -u postgres createdb -O ability_app ability_business
```

Grant only required application privileges; do not grant superuser or CREATEDB.

## Node.js 20+ installation

Use an approved NodeSource repository or official package method:

```bash
node --version
npm --version
```

Both must report Node.js 20+ and a compatible npm. Do not use Windows node_modules.

## Netlify future sequence

1. Set `API_BASE_URL` in Netlify build environment to the exact Oracle HTTPS API origin.
2. Use `netlify.toml.example` as the approved config template.
3. Build with `netlify-build.sh` to generate `frontend/runtime-config.js`.
4. Set backend `CORS_ORIGINS` to the exact Netlify site origin and any approved custom domain.
5. Verify PWA install, service worker update, API calls, CORS, uploads, login, and
   purchase/sale flows.

## Initial administrator setup

The first administrator can be created only when the database has no user rows and
the backend has `INITIAL_SETUP_TOKEN` configured. The setup screen requires that
token and a 6-8 digit PIN. It is a one-time operation protected by a PostgreSQL
advisory lock. Remove the token from the hosted backend environment after the
administrator is created, then restart the API. Do not publish or place this token
in Netlify configuration.

The API binds to `127.0.0.1` by default. Keep it behind the configured HTTPS reverse
proxy; do not expose port 3000 or PostgreSQL port 5432 publicly.

## Free-tier/cost uncertainty

Oracle Always Free availability, VM shape, ARM/x86 eligibility, network egress,
public IPv4, boot volume, and account/region restrictions change. Confirm current
Oracle terms before purchase or account creation. The VM may be unavailable,
capacity constrained, or require a paid account. A public IPv4 or DNS/HTTPS
certificate may have cost/availability constraints. Keep a paid fallback budget.

Netlify free tier limits build minutes, bandwidth, concurrent builds, deploy
previews, functions/add-ons, team features, and domain/TLS behavior. Confirm current
limits. The static/PWA app is a good free-tier fit, but API traffic is on Oracle,
not Netlify. Netlify cannot host the PostgreSQL/API in this architecture.

No cost figure is guaranteed. Verify current provider prices and account credits.

## Phase 3.3 Oracle account and staging workflow

1. Read `oracle-account-registration-guide.md`.
2. Use the official Oracle signup page.
3. Do not upgrade to Pay As You Go.
4. Read `oracle-always-free-resource-assessment.md`.
5. Confirm current Always Free shape, region, public IPv4, storage, and cost.
6. Obtain explicit approval before resource creation.
7. Create Oracle VM only after account/region/shape/cost confirmation.
8. Use Ubuntu 22.04/24.04.
9. Use Ampere A1 2 OCPU/12 GB if current Always Free limits permit.
10. Install Node.js 20+, PostgreSQL 16+, Caddy.
11. Keep PostgreSQL private.
12. Configure persistent uploads.
13. Configure HTTPS/domain/DNS.
14. Deploy staging backend.
15. Configure Netlify staging API URL.
16. Test PWA, login, products, purchases, sales, uploads, reports, and backups.
17. Do not migrate the original database until approval.
